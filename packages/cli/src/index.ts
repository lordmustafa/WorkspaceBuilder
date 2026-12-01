#!/usr/bin/env node
import { Command } from 'commander';
import pc from 'picocolors';
import path from 'node:path';
import {
  ARCHITECTURES,
  DESIGN_PATTERNS,
  formatFileTree,
  generateWorkspace,
  getPresetById,
  LANGUAGES,
  PRESETS,
  type ArchitectureId,
  type DatabaseId,
  type DesignPatternId,
  type FrameworkId,
  type LanguageId,
  type MessagingId,
  type ProjectScale,
  type ProjectType,
  type WorkspaceBlueprint,
} from '@workspace-builder/core';
import { auditWorkspaceOnDisk, readBlueprintFile, writeWorkspaceToDisk } from '@workspace-builder/core/node';
import { runInteractiveWizard } from './wizard.js';

const program = new Command();

function parseCsv(value?: string): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

program
  .name('workspace-builder')
  .description('Modern Software Workspace Builder — Architectures, Design Patterns, Latest Libs & Infra')
  .version('1.0.0');

program
  .command('init', { isDefault: true })
  .description('Launch the interactive WorkspaceBuilder wizard')
  .option('--offline', 'Skip live package registry lookups and use curated fallback versions')
  .action(async (opts: { offline?: boolean }) => {
    await runInteractiveWizard({ offline: opts.offline });
  });

program
  .command('create <projectName>')
  .description('Generate a workspace non-interactively using flags, a preset, or a blueprint JSON file')
  .option('--preset <id>', 'Start from a curated preset ID')
  .option('--blueprint <file>', 'Load configuration from a workspace.blueprint.json file')
  .option('--type <projectType>', 'Project type (backend|frontend|fullstack|mobile|polyglot-monorepo|cli|library)')
  .option('--scale <scale>', 'Target scale (mvp|startup|enterprise)')
  .option('--lang <languages>', 'Comma-separated languages (typescript,python,go,rust,dart,csharp,java)')
  .option('--framework <frameworks>', 'Comma-separated frameworks')
  .option('--arch <architecture>', 'Architecture ID')
  .option('--patterns <patterns>', 'Comma-separated design pattern IDs')
  .option('--db <databases>', 'Comma-separated databases (postgresql,mysql,mongodb,sqlite,redis)')
  .option('--messaging <brokers>', 'Comma-separated brokers (kafka,rabbitmq,bullmq,nats)')
  .option('--domains <domains>', 'Comma-separated sample domain modules (e.g. users,orders,billing)')
  .option('--out <dir>', 'Target output directory')
  .option('--dry-run', 'Preview tree and advice without writing files')
  .option('--offline', 'Use fallback package versions without network calls')
  .option('--overwrite', 'Overwrite existing files in target directory')
  .action(async (projectName: string, opts) => {
    let base: Partial<WorkspaceBlueprint> = {};

    if (opts.blueprint) {
      base = await readBlueprintFile(opts.blueprint);
    } else if (opts.preset) {
      const preset = getPresetById(opts.preset);
      if (!preset) {
        console.error(pc.red(`Unknown preset "${opts.preset}". Run "workspace-builder presets" to list available presets.`));
        process.exit(1);
      }
      base = { ...preset.blueprint };
    }

    const input: Partial<WorkspaceBlueprint> = {
      ...base,
      projectName,
      projectType: (opts.type as ProjectType) ?? base.projectType,
      scale: (opts.scale as ProjectScale) ?? base.scale,
      languages: opts.lang ? (parseCsv(opts.lang) as LanguageId[]) : base.languages,
      frameworks: opts.framework ? (parseCsv(opts.framework) as FrameworkId[]) : base.frameworks,
      architecture: (opts.arch as ArchitectureId) ?? base.architecture,
      designPatterns: opts.patterns ? (parseCsv(opts.patterns) as DesignPatternId[]) : base.designPatterns,
      infrastructure: {
        databases: opts.db ? (parseCsv(opts.db) as DatabaseId[]) : base.infrastructure?.databases ?? ['postgresql'],
        messaging: opts.messaging ? (parseCsv(opts.messaging) as MessagingId[]) : base.infrastructure?.messaging ?? [],
        containers: base.infrastructure?.containers ?? ['docker'],
        cicd: base.infrastructure?.cicd ?? ['github-actions'],
        observability: base.infrastructure?.observability ?? ['structured-logging', 'healthchecks'],
        auth: base.infrastructure?.auth ?? 'jwt',
        testing: base.infrastructure?.testing ?? ['unit', 'integration'],
      },
      extras: {
        generateAdrs: base.extras?.generateAdrs ?? true,
        generateArchitectureDocs: base.extras?.generateArchitectureDocs ?? true,
        generateAiContext: base.extras?.generateAiContext ?? true,
        resolveLatestVersions: !opts.offline,
        sampleDomains: opts.domains ? parseCsv(opts.domains) : base.extras?.sampleDomains ?? ['users', 'orders'],
        includeSampleTests: base.extras?.includeSampleTests ?? true,
        license: base.extras?.license ?? 'MIT',
      },
    };

    const ws = await generateWorkspace(input, { offline: opts.offline });

    console.log(pc.bold(pc.cyan(`\nWorkspace: ${ws.blueprint.projectName}`)));
    console.log(pc.dim(`Architecture: ${ws.blueprint.architecture} | Files: ${ws.stats.totalFiles} | Dirs: ${ws.stats.totalDirectories}\n`));
    console.log(formatFileTree(ws.tree));

    if (ws.advice.length > 0) {
      console.log(pc.bold('\nAdvisor Report:'));
      for (const item of ws.advice) {
        const icon = item.severity === 'error' ? pc.red('✖') : item.severity === 'warning' ? pc.yellow('▲') : pc.cyan('ℹ');
        console.log(`  ${icon} ${pc.bold(item.title)} — ${item.message}`);
      }
    }

    if (opts.dryRun) {
      console.log(pc.yellow('\n[dry-run] No files were written to disk.'));
      return;
    }

    const targetDir = opts.out ? path.resolve(opts.out) : path.resolve(process.cwd(), ws.blueprint.projectName);
    const res = await writeWorkspaceToDisk(ws, targetDir, { overwrite: opts.overwrite });
    console.log(pc.green(`\n✔ Created ${res.writtenFiles.length} files in ${res.outputDir}`));
  });

program
  .command('presets')
  .description('List all built-in production architecture presets')
  .action(() => {
    console.log(pc.bold(pc.cyan('\nBuilt-in WorkspaceBuilder Presets:\n')));
    for (const preset of PRESETS) {
      console.log(`  ${pc.bold(pc.green(preset.id))} — ${preset.name}`);
      console.log(`    ${pc.dim(preset.tagline)}`);
      console.log(`    ${pc.dim(`Arch: ${preset.blueprint.architecture} | Patterns: ${preset.blueprint.designPatterns.join(', ')}`)}\n`);
    }
  });

program
  .command('catalog [section]')
  .description('Inspect supported languages, architectures, or modern design patterns')
  .action((section?: string) => {
    if (!section || section === 'architectures') {
      console.log(pc.bold(pc.cyan('\nArchitectures (Ranked by 2026 Industry Adoption):\n')));
      for (const a of ARCHITECTURES) {
        console.log(`  #${a.popularityRank} ${pc.bold(a.id)} (${a.scope}) — ${a.name}`);
        console.log(`     ${pc.dim(a.summary)}\n`);
      }
    }
    if (!section || section === 'patterns') {
      console.log(pc.bold(pc.cyan('\nModern Design Patterns (22 Curated):\n')));
      for (const dp of DESIGN_PATTERNS) {
        console.log(`  • ${pc.bold(dp.id)} [${dp.category} | ${dp.popularity}] — ${dp.name}`);
        console.log(`    Solves: ${pc.dim(dp.solves)}`);
      }
    }
    if (section === 'languages') {
      console.log(pc.bold(pc.cyan('\nSupported Languages:\n')));
      for (const l of LANGUAGES) {
        console.log(`  • ${pc.bold(l.id)} — ${l.name} (${l.ecosystem})`);
      }
    }
  });

program
  .command('audit [dir]')
  .description('Audit an existing repository for architecture, DevOps, security, and AI-readiness')
  .action(async (dir = '.') => {
    const report = await auditWorkspaceOnDisk(dir);
    console.log(pc.bold(pc.cyan(`\nWorkspace Audit — ${report.targetDir}`)));
    console.log(`Score: ${pc.bold(report.grade === 'A' ? pc.green(`${report.score}/100 (Grade ${report.grade})`) : pc.yellow(`${report.score}/100 (Grade ${report.grade})`))}`);
    console.log(`Languages: ${report.detectedLanguages.join(', ') || 'None detected'}`);
    console.log(`Architecture hints: ${report.detectedArchitectureHints.join(', ') || 'None detected'}\n`);

    for (const check of report.checks) {
      const icon = check.passed ? pc.green('✔') : check.severity === 'critical' ? pc.red('✖') : pc.yellow('○');
      console.log(`  ${icon} ${pc.bold(check.name)} ${pc.dim(`[${check.category}]`)}`);
      if (!check.passed && check.recommendation) {
        console.log(`     ${pc.dim(`→ ${check.recommendation}`)}`);
      }
    }
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(pc.red(err instanceof Error ? err.message : String(err)));
  process.exit(1);
});
