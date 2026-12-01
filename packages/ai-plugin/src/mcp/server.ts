#!/usr/bin/env node
import readline from 'node:readline';
import { executeWorkspaceTool, WORKSPACE_AI_TOOLS } from '../tools/index.js';

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

/**
 * Pure JSON-RPC 2.0 MCP message handler (usable over stdio, HTTP/SSE, or directly in tests).
 */
export async function handleMcpMessage(msg: JsonRpcRequest): Promise<JsonRpcResponse | null> {
  // Notifications have no id and expect no response
  if (msg.id === undefined) {
    return null;
  }

  try {
    switch (msg.method) {
      case 'initialize':
        return {
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: {
              tools: {},
              prompts: {},
            },
            serverInfo: {
              name: 'workspace-builder-mcp',
              version: '1.0.0',
            },
          },
        };

      case 'ping':
        return { jsonrpc: '2.0', id: msg.id, result: {} };

      case 'tools/list':
        return {
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            tools: WORKSPACE_AI_TOOLS.map((t) => ({
              name: t.name,
              description: t.description,
              inputSchema: t.inputSchema,
            })),
          },
        };

      case 'tools/call': {
        const name = String(msg.params?.name ?? '');
        const args = (msg.params?.arguments ?? {}) as Record<string, unknown>;
        const outcome = await executeWorkspaceTool(name, args);
        return {
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            isError: !outcome.ok,
            content: [
              {
                type: 'text',
                text: JSON.stringify(outcome.ok ? outcome.data : { error: outcome.error }, null, 2),
              },
            ],
          },
        };
      }

      case 'prompts/list':
        return {
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            prompts: [
              {
                name: 'architect-workspace',
                description: 'Design and scaffold a complete software workspace from a natural language description.',
                arguments: [
                  { name: 'idea', description: 'Describe the application, domain, and target scale', required: true },
                ],
              },
            ],
          },
        };

      case 'prompts/get': {
        const idea = String((msg.params?.arguments as Record<string, unknown> | undefined)?.idea ?? '');
        return {
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            messages: [
              {
                role: 'user',
                content: {
                  type: 'text',
                  text: `Use list_workspace_catalog and recommend_and_validate to design the best modern architecture and design patterns for: ${idea}. Then call preview_workspace or generate_workspace.`,
                },
              },
            ],
          },
        };
      }

      default:
        return {
          jsonrpc: '2.0',
          id: msg.id,
          error: { code: -32601, message: `Method not found: ${msg.method}` },
        };
    }
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id: msg.id,
      error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
    };
  }
}

export function startMcpStdioServer(): void {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed) as JsonRpcRequest;
      const res = await handleMcpMessage(req);
      if (res) {
        process.stdout.write(JSON.stringify(res) + '\n');
      }
    } catch {
      const parseErr: JsonRpcResponse = {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error' },
      };
      process.stdout.write(JSON.stringify(parseErr) + '\n');
    }
  });
}

// Run stdio server automatically when invoked directly as `workspace-ai-mcp`
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('/mcp/server.js');
if (invokedDirectly) {
  startMcpStdioServer();
}
