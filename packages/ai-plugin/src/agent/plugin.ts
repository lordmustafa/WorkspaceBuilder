import {
  ARCHITECTURES,
  DESIGN_PATTERNS,
  FRAMEWORKS,
  generateWorkspace,
  LANGUAGES,
  normalizeBlueprint,
  type GeneratedWorkspace,
  type WorkspaceBlueprint,
} from '@workspace-builder/core';
import { writeWorkspaceToDisk } from '@workspace-builder/core/node';
import type { AIMessage, AIProviderAdapter } from '../providers/types.js';
import { executeWorkspaceTool, WORKSPACE_AI_TOOLS } from '../tools/index.js';

export interface AIDesignOptions {
  /** If provided, writes the generated workspace directly to disk */
  targetDir?: string;
  overwrite?: boolean;
  offline?: boolean;
  maxTurns?: number;
}

export interface AIDesignResult {
  provider: string;
  model: string;
  summary: string;
  workspace: GeneratedWorkspace;
  writtenTo?: string;
  toolHistory: Array<{ tool: string; args: Record<string, unknown>; ok: boolean }>;
}

function buildSystemPrompt(): string {
  const langs = LANGUAGES.map((l) => l.id).join(', ');
  const fws = FRAMEWORKS.map((f) => `${f.id}(${f.language})`).join(', ');
  const archs = ARCHITECTURES.map((a) => `${a.id}`).join(', ');
  const patterns = DESIGN_PATTERNS.map((p) => p.id).join(', ');

  return `You are WorkspaceBuilder AI Architect — an expert software architect plugin that works with any AI model provider.
Your job is to understand the user's software idea (in Arabic or English) and build an optimal, complete WorkspaceBlueprint using the latest 2026 architectures and design patterns.

Available IDs:
- languages: ${langs}
- frameworks: ${fws}
- architectures: ${archs}
- designPatterns: ${patterns}
- databases: postgresql, mysql, mongodb, sqlite, redis
- messaging: kafka, rabbitmq, bullmq, nats
- containers: docker, kubernetes, terraform
- cicd: github-actions, gitlab-ci
- observability: opentelemetry, structured-logging, healthchecks
- auth: jwt, oauth2, session, none

Instructions:
1. Extract custom domain modules from the user's request into \`extras.sampleDomains\` (e.g. ["patients", "appointments", "billing"] for a clinic app).
2. Avoid over-engineering MVPs; prefer \`modular-vertical-hybrid\` for modern backends and \`feature-sliced-design\` for complex frontends.
3. Call \`generate_workspace\` with the finalized \`blueprint\` object. If tool calling is unavailable, return ONLY a valid JSON block containing the \`WorkspaceBlueprint\`.
4. After generating, summarize your architectural choices clearly in the same language the user used.`;
}

function extractBlueprintJson(text: string): Partial<WorkspaceBlueprint> | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text.trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
    if (parsed.blueprint && typeof parsed.blueprint === 'object') {
      return parsed.blueprint as Partial<WorkspaceBlueprint>;
    }
    return parsed as Partial<WorkspaceBlueprint>;
  } catch {
    return null;
  }
}

/**
 * Standalone, Provider-Agnostic AI Plugin for WorkspaceBuilder.
 * Accepts ANY AIProviderAdapter (OpenAI, Anthropic, Gemini, Ollama, OpenAI-compatible, or custom).
 */
export class WorkspaceAIPlugin {
  constructor(private readonly provider: AIProviderAdapter) {}

  async designFromPrompt(prompt: string, options?: AIDesignOptions): Promise<AIDesignResult> {
    const messages: AIMessage[] = [
      { role: 'system', content: buildSystemPrompt() },
      {
        role: 'user',
        content: options?.targetDir
          ? `${prompt}\n\nTarget output directory (if calling generate_workspace): ${options.targetDir}`
          : prompt,
      },
    ];

    const maxTurns = options?.maxTurns ?? 5;
    const toolHistory: AIDesignResult['toolHistory'] = [];
    let latestWorkspace: GeneratedWorkspace | undefined;
    let finalText = '';
    let lastProvider = this.provider.kind as string;
    let lastModel = this.provider.model;

    for (let turn = 0; turn < maxTurns; turn++) {
      const response = await this.provider.chat({
        messages,
        tools: WORKSPACE_AI_TOOLS,
        temperature: 0.2,
      });

      lastProvider = response.provider;
      lastModel = response.model;
      finalText = response.content;

      if (response.toolCalls.length === 0) {
        // Model finished without calling tools — check if it returned a JSON blueprint directly
        if (!latestWorkspace) {
          const extracted = extractBlueprintJson(response.content);
          if (extracted) {
            latestWorkspace = await generateWorkspace(normalizeBlueprint(extracted), {
              offline: options?.offline,
            });
          }
        }
        break;
      }

      messages.push({
        role: 'assistant',
        content: response.content,
        toolCalls: response.toolCalls,
      });

      for (const tc of response.toolCalls) {
        const toolArgs = { ...tc.arguments };
        if (tc.name === 'generate_workspace') {
          if (options?.offline !== undefined) toolArgs.offline = options.offline;
          if (options?.targetDir && !toolArgs.targetDir) toolArgs.targetDir = options.targetDir;
          if (options?.overwrite !== undefined) toolArgs.overwrite = options.overwrite;
        }

        const result = await executeWorkspaceTool(tc.name, toolArgs, {
          defaultOffline: options?.offline,
        });

        toolHistory.push({ tool: tc.name, args: toolArgs, ok: result.ok });
        if (result.workspace) {
          latestWorkspace = result.workspace;
        }

        messages.push({
          role: 'tool',
          toolCallId: tc.id,
          toolName: tc.name,
          content: JSON.stringify(result.ok ? result.data : { error: result.error }),
        });
      }
    }

    if (!latestWorkspace) {
      throw new Error(
        `AI model (${lastProvider}:${lastModel}) did not invoke generate_workspace or return a valid WorkspaceBlueprint JSON.`
      );
    }

    let writtenTo: string | undefined;
    if (options?.targetDir) {
      const alreadyWritten = toolHistory.some((h) => h.tool === 'generate_workspace' && h.ok && h.args.targetDir);
      if (!alreadyWritten) {
        const res = await writeWorkspaceToDisk(latestWorkspace, options.targetDir, {
          overwrite: options.overwrite,
        });
        writtenTo = res.outputDir;
      } else {
        writtenTo = options.targetDir;
      }
    }

    return {
      provider: lastProvider,
      model: lastModel,
      summary:
        finalText.trim() ||
        `Generated ${latestWorkspace.blueprint.projectName} (${latestWorkspace.blueprint.architecture}) with ${latestWorkspace.stats.totalFiles} files.`,
      workspace: latestWorkspace,
      writtenTo,
      toolHistory,
    };
  }
}
