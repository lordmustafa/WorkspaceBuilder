import { describe, expect, it } from 'vitest';
import {
  AnthropicProviderAdapter,
  executeWorkspaceTool,
  FallbackAIProvider,
  GeminiProviderAdapter,
  getToolSchemas,
  handleMcpMessage,
  OllamaProviderAdapter,
  OpenAIProviderAdapter,
  WorkspaceAIPlugin,
  type AIChatRequest,
  type AIChatResponse,
  type AIProviderAdapter,
} from '../src/index.js';

describe('@workspace-builder/ai-plugin', () => {
  it('translates workspace tools into OpenAI, Anthropic, Gemini, and MCP schemas', () => {
    const openai = getToolSchemas('openai') as Array<{ type: string; function: { name: string } }>;
    const anthropic = getToolSchemas('anthropic') as Array<{ name: string; input_schema: unknown }>;
    const gemini = getToolSchemas('gemini') as Array<{ functionDeclarations: Array<{ name: string }> }>;
    const mcp = getToolSchemas('mcp') as Array<{ name: string; inputSchema: unknown }>;

    expect(openai.length).toBe(5);
    expect(openai[0].type).toBe('function');
    expect(anthropic[0].input_schema).toBeDefined();
    expect(gemini[0].functionDeclarations.length).toBe(5);
    expect(mcp[0].inputSchema).toBeDefined();
  });

  it('normalizes OpenAI, Anthropic, Gemini, and Ollama responses consistently', async () => {
    const openai = new OpenAIProviderAdapter({
      apiKey: 'test',
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: '',
                  tool_calls: [
                    { id: 'c1', function: { name: 'list_workspace_catalog', arguments: '{"section":"presets"}' } },
                  ],
                },
              },
            ],
          }),
          { status: 200 }
        ),
    });
    const r1 = await openai.chat({ messages: [{ role: 'user', content: 'hi' }] });
    expect(r1.toolCalls[0].name).toBe('list_workspace_catalog');

    const anthropic = new AnthropicProviderAdapter({
      apiKey: 'test',
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            content: [
              { type: 'text', text: 'Designing...' },
              { type: 'tool_use', id: 'tu1', name: 'preview_workspace', input: { blueprint: { projectName: 'a' } } },
            ],
          }),
          { status: 200 }
        ),
    });
    const r2 = await anthropic.chat({ messages: [{ role: 'user', content: 'hi' }] });
    expect(r2.toolCalls[0].name).toBe('preview_workspace');

    const gemini = new GeminiProviderAdapter({
      apiKey: 'test',
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ functionCall: { name: 'list_workspace_catalog', args: { section: 'patterns' } } }],
                },
              },
            ],
          }),
          { status: 200 }
        ),
    });
    const r3 = await gemini.chat({ messages: [{ role: 'user', content: 'hi' }] });
    expect(r3.toolCalls[0].name).toBe('list_workspace_catalog');

    const ollama = new OllamaProviderAdapter({
      model: 'qwen2.5-coder:7b',
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            message: {
              content: 'ready',
              tool_calls: [{ function: { name: 'list_workspace_catalog', arguments: { section: 'languages' } } }],
            },
          }),
          { status: 200 }
        ),
    });
    const r4 = await ollama.chat({ messages: [{ role: 'user', content: 'hi' }] });
    expect(r4.toolCalls[0].name).toBe('list_workspace_catalog');
  });

  it('fails over cleanly with FallbackAIProvider when primary provider fails', async () => {
    const failing: AIProviderAdapter = {
      kind: 'openai',
      model: 'primary',
      chat: async () => {
        throw new Error('rate limit');
      },
    };
    const backup: AIProviderAdapter = {
      kind: 'ollama',
      model: 'local-backup',
      chat: async () => ({ provider: 'ollama', model: 'local-backup', content: 'ok', toolCalls: [] }),
    };

    const provider = new FallbackAIProvider([failing, backup]);
    const res = await provider.chat({ messages: [{ role: 'user', content: 'ping' }] });
    expect(res.provider).toBe('ollama');
    expect(res.content).toBe('ok');
  });

  it('runs WorkspaceAIPlugin end-to-end tool loop to generate a custom domain workspace', async () => {
    let turn = 0;
    const mockProvider: AIProviderAdapter = {
      kind: 'gemini',
      model: 'gemini-2.5-flash',
      chat: async (_req: AIChatRequest): Promise<AIChatResponse> => {
        turn++;
        if (turn === 1) {
          return {
            provider: 'gemini',
            model: 'gemini-2.5-flash',
            content: '',
            toolCalls: [
              {
                id: 'tc_1',
                name: 'generate_workspace',
                arguments: {
                  blueprint: {
                    projectName: 'clinic-saas',
                    projectType: 'backend',
                    scale: 'startup',
                    languages: ['typescript'],
                    frameworks: ['hono'],
                    architecture: 'modular-vertical-hybrid',
                    designPatterns: ['result-pattern', 'cqrs', 'idempotency-key', 'schema-validation'],
                    extras: { sampleDomains: ['patients', 'appointments', 'billing'] },
                  },
                },
              },
            ],
          };
        }
        return {
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          content: 'Built clinic-saas with Modular Monolith + Vertical Slices for patients, appointments, and billing.',
          toolCalls: [],
        };
      },
    };

    const plugin = new WorkspaceAIPlugin(mockProvider);
    const result = await plugin.designFromPrompt('Build a clinic booking SaaS with patients, appointments, and billing', {
      offline: true,
    });

    expect(result.workspace.blueprint.projectName).toBe('clinic-saas');
    expect(result.workspace.files.some((f) => f.path.includes('modules/patients/'))).toBe(true);
    expect(result.workspace.files.some((f) => f.path.includes('modules/appointments/'))).toBe(true);
    expect(result.toolHistory.length).toBe(1);
    expect(result.summary).toContain('clinic-saas');
  });

  it('handles JSON-RPC 2.0 MCP server protocol messages (initialize, tools/list, tools/call)', async () => {
    const init = await handleMcpMessage({ jsonrpc: '2.0', id: 1, method: 'initialize' });
    expect((init?.result as { serverInfo: { name: string } }).serverInfo.name).toBe('workspace-builder-mcp');

    const list = await handleMcpMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    expect((list?.result as { tools: unknown[] }).tools.length).toBe(5);

    const call = await handleMcpMessage({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {
        name: 'preview_workspace',
        arguments: {
          offline: true,
          blueprint: {
            projectName: 'mcp-demo',
            languages: ['python'],
            frameworks: ['fastapi'],
            architecture: 'hexagonal',
            designPatterns: ['result-pattern', 'ai-provider-adapter'],
          },
        },
      },
    });
    const contentText = (call?.result as { content: Array<{ text: string }> }).content[0].text;
    expect(contentText).toContain('mcp-demo');

    const directTool = await executeWorkspaceTool('list_workspace_catalog', { section: 'architectures' });
    expect(directTool.ok).toBe(true);
  });
});
