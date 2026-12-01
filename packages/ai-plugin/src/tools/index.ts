import {
  adviseBlueprint,
  ARCHITECTURES,
  DESIGN_PATTERNS,
  formatFileTree,
  FRAMEWORKS,
  generateWorkspace,
  LANGUAGES,
  normalizeBlueprint,
  PRESETS,
  recommendStack,
  type GeneratedWorkspace,
  type ProjectScale,
  type ProjectType,
  type WorkspaceBlueprint,
} from '@workspace-builder/core';
import { auditWorkspaceOnDisk, writeWorkspaceToDisk } from '@workspace-builder/core/node';
import { toAnthropicTools, toGeminiTools, toOpenAITools } from '../providers/adapters.js';
import type { AIToolDefinition } from '../providers/types.js';

export const WORKSPACE_AI_TOOLS: AIToolDefinition[] = [
  {
    name: 'list_workspace_catalog',
    description:
      'Returns all supported languages, frameworks, 2026 architectures, 22 modern design patterns, and curated presets.',
    inputSchema: {
      type: 'object',
      properties: {
        section: {
          type: 'string',
          enum: ['all', 'languages', 'frameworks', 'architectures', 'patterns', 'presets'],
          description: 'Which catalog section to retrieve (defaults to all).',
        },
      },
    },
  },
  {
    name: 'recommend_and_validate',
    description:
      'Recommends optimal architecture & design patterns for a project type/scale, or validates a candidate blueprint for over-engineering and mismatches.',
    inputSchema: {
      type: 'object',
      properties: {
        projectType: {
          type: 'string',
          enum: ['backend', 'frontend', 'fullstack', 'mobile', 'polyglot-monorepo', 'cli', 'library'],
        },
        scale: { type: 'string', enum: ['mvp', 'startup', 'enterprise'] },
        blueprint: {
          type: 'object',
          description: 'Optional partial WorkspaceBlueprint to validate with the Compatibility Advisor.',
        },
      },
    },
  },
  {
    name: 'preview_workspace',
    description:
      'Generates a dry-run virtual workspace from a blueprint and returns its directory tree, stats, resolved library versions, and compatibility report without touching disk.',
    inputSchema: {
      type: 'object',
      properties: {
        blueprint: {
          type: 'object',
          description: 'Partial or complete WorkspaceBlueprint object.',
        },
        offline: {
          type: 'boolean',
          description: 'Skip live package registry requests when true.',
        },
      },
      required: ['blueprint'],
    },
  },
  {
    name: 'generate_workspace',
    description:
      'Generates a complete software workspace (folders, pattern starter code, Docker/K8s/CI, ADRs, ARCHITECTURE.md, AGENTS.md) and optionally writes it to targetDir.',
    inputSchema: {
      type: 'object',
      properties: {
        blueprint: {
          type: 'object',
          description:
            'WorkspaceBlueprint: { projectName, description, projectType, scale, languages, frameworks, architecture, designPatterns, infrastructure, extras }.',
        },
        targetDir: {
          type: 'string',
          description: 'Optional filesystem path where files will be written. If omitted, returns files virtually.',
        },
        overwrite: { type: 'boolean', description: 'Overwrite existing files in targetDir (default false).' },
        offline: { type: 'boolean', description: 'Use fallback package versions without network calls.' },
      },
      required: ['blueprint'],
    },
  },
  {
    name: 'audit_workspace',
    description:
      'Inspects an existing project folder on disk and scores its architecture, DevOps, security, documentation, and AI-readiness health (0-100).',
    inputSchema: {
      type: 'object',
      properties: {
        targetDir: { type: 'string', description: 'Path to the existing repository/workspace to audit.' },
      },
      required: ['targetDir'],
    },
  },
];

export function getToolSchemas(format: 'openai' | 'anthropic' | 'gemini' | 'mcp') {
  if (format === 'openai') return toOpenAITools(WORKSPACE_AI_TOOLS);
  if (format === 'anthropic') return toAnthropicTools(WORKSPACE_AI_TOOLS);
  if (format === 'gemini') return toGeminiTools(WORKSPACE_AI_TOOLS);
  return WORKSPACE_AI_TOOLS;
}

export interface ToolExecutionResult {
  ok: boolean;
  data?: unknown;
  workspace?: GeneratedWorkspace;
  error?: string;
}

export async function executeWorkspaceTool(
  name: string,
  args: Record<string, unknown>,
  options?: { defaultOffline?: boolean }
): Promise<ToolExecutionResult> {
  try {
    switch (name) {
      case 'list_workspace_catalog': {
        const section = String(args.section ?? 'all');
        const payload: Record<string, unknown> = {};
        if (section === 'all' || section === 'languages') {
          payload.languages = LANGUAGES.map((l) => ({ id: l.id, name: l.name, ecosystem: l.ecosystem }));
        }
        if (section === 'all' || section === 'frameworks') {
          payload.frameworks = FRAMEWORKS.map((f) => ({
            id: f.id,
            name: f.name,
            language: f.language,
            category: f.category,
          }));
        }
        if (section === 'all' || section === 'architectures') {
          payload.architectures = ARCHITECTURES.map((a) => ({
            id: a.id,
            rank: a.popularityRank,
            name: a.name,
            scope: a.scope,
            summary: a.summary,
          }));
        }
        if (section === 'all' || section === 'patterns') {
          payload.patterns = DESIGN_PATTERNS.map((p) => ({
            id: p.id,
            category: p.category,
            popularity: p.popularity,
            name: p.name,
            solves: p.solves,
          }));
        }
        if (section === 'all' || section === 'presets') {
          payload.presets = PRESETS.map((pr) => ({ id: pr.id, name: pr.name, tagline: pr.tagline }));
        }
        return { ok: true, data: payload };
      }

      case 'recommend_and_validate': {
        const out: Record<string, unknown> = {};
        if (args.projectType && args.scale) {
          out.recommendation = recommendStack({
            projectType: args.projectType as ProjectType,
            scale: args.scale as ProjectScale,
          });
        }
        if (args.blueprint && typeof args.blueprint === 'object') {
          const bp = normalizeBlueprint(args.blueprint as Partial<WorkspaceBlueprint>);
          out.normalizedBlueprint = bp;
          out.advice = adviseBlueprint(bp);
        }
        return { ok: true, data: out };
      }

      case 'preview_workspace': {
        const bp = (args.blueprint ?? {}) as Partial<WorkspaceBlueprint>;
        const offline = Boolean(args.offline ?? options?.defaultOffline ?? false);
        const ws = await generateWorkspace(bp, { offline });
        return {
          ok: true,
          workspace: ws,
          data: {
            projectName: ws.blueprint.projectName,
            architecture: ws.blueprint.architecture,
            stats: ws.stats,
            advice: ws.advice,
            tree: formatFileTree(ws.tree),
            files: ws.files.map((f) => ({ path: f.path, category: f.category, description: f.description })),
          },
        };
      }

      case 'generate_workspace': {
        const bp = (args.blueprint ?? {}) as Partial<WorkspaceBlueprint>;
        const offline = Boolean(args.offline ?? options?.defaultOffline ?? false);
        const ws = await generateWorkspace(bp, { offline });
        let written: Awaited<ReturnType<typeof writeWorkspaceToDisk>> | undefined;
        if (typeof args.targetDir === 'string' && args.targetDir.trim()) {
          written = await writeWorkspaceToDisk(ws, args.targetDir.trim(), {
            overwrite: Boolean(args.overwrite),
          });
        }
        return {
          ok: true,
          workspace: ws,
          data: {
            projectName: ws.blueprint.projectName,
            architecture: ws.blueprint.architecture,
            stats: ws.stats,
            advice: ws.advice,
            tree: formatFileTree(ws.tree),
            written,
          },
        };
      }

      case 'audit_workspace': {
        const targetDir = String(args.targetDir ?? '.');
        const report = await auditWorkspaceOnDisk(targetDir);
        return { ok: true, data: report };
      }

      default:
        return { ok: false, error: `Unknown tool: ${name}` };
    }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
