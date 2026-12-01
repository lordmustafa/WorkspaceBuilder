#!/usr/bin/env node
import { Command } from 'commander';
import pc from 'picocolors';
import { formatFileTree } from '@workspace-builder/core';
import { WorkspaceAIPlugin } from './agent/plugin.js';
import { startMcpStdioServer } from './mcp/server.js';
import { createAIProvider } from './providers/adapters.js';
import type { AIProviderKind } from './providers/types.js';
import { getToolSchemas } from './tools/index.js';

const program = new Command();

program
  .name('workspace-ai')
  .description('Standalone Provider-Agnostic AI Plugin & MCP Server for WorkspaceBuilder')
  .version('1.0.0');

program
  .command('generate <prompt>')
  .description('Describe any software project (Arabic or English) and let any AI provider design & scaffold it')
  .option('--provider <kind>', 'AI provider: openai | anthropic | gemini | ollama | openai-compatible', process.env.AI_PROVIDER ?? 'openai')
  .option('--model <name>', 'Model name (e.g. gpt-4o-mini, claude-sonnet-4-20250514, gemini-2.5-flash, qwen2.5-coder:7b)', process.env.AI_MODEL)
  .option('--api-key <key>', 'Provider API key (defaults to provider env var)')
  .option('--base-url <url>', 'Custom base URL for Ollama / OpenRouter / Groq / DeepSeek / vLLM / LM Studio', process.env.AI_BASE_URL)
  .option('--out <dir>', 'Write generated workspace to this directory')
  .option('--offline', 'Skip live package version lookups')
  .option('--overwrite', 'Overwrite existing files in target directory')
  .action(async (prompt: string, opts) => {
    const adapter = createAIProvider({
      provider: opts.provider as AIProviderKind,
      model: opts.model,
      apiKey: opts.apiKey,
      baseUrl: opts.baseUrl,
    });

    console.log(pc.cyan(`🤖 Designing workspace with ${adapter.kind} (${adapter.model})...`));
    const plugin = new WorkspaceAIPlugin(adapter);
    const result = await plugin.designFromPrompt(prompt, {
      targetDir: opts.out,
      offline: opts.offline,
      overwrite: opts.overwrite,
    });

    console.log(pc.bold(pc.green(`\n✔ ${result.workspace.blueprint.projectName}`)));
    console.log(pc.dim(`Architecture: ${result.workspace.blueprint.architecture} | Files: ${result.workspace.stats.totalFiles}\n`));
    console.log(result.summary);
    console.log('\n' + formatFileTree(result.workspace.tree));

    if (result.writtenTo) {
      console.log(pc.green(`\n✔ Written to: ${result.writtenTo}`));
    } else {
      console.log(pc.yellow('\n(Dry-run preview — pass --out ./my-dir to write files to disk)'));
    }
  });

program
  .command('tools')
  .description('Export WorkspaceBuilder tool schemas for OpenAI, Anthropic, Gemini, or MCP agents')
  .option('--format <fmt>', 'Schema format: openai | anthropic | gemini | mcp', 'openai')
  .action((opts: { format: 'openai' | 'anthropic' | 'gemini' | 'mcp' }) => {
    console.log(JSON.stringify(getToolSchemas(opts.format), null, 2));
  });

program
  .command('mcp')
  .description('Start the standalone Model Context Protocol (MCP) server over stdio')
  .action(() => {
    startMcpStdioServer();
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(pc.red(err instanceof Error ? err.message : String(err)));
  process.exit(1);
});
