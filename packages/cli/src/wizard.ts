import * as p from '@clack/prompts';
import pc from 'picocolors';
import {
  ARCHITECTURES,
  AUTH_OPTIONS,
  CICD_OPTIONS,
  CONTAINERS,
  DATABASES,
  DESIGN_PATTERNS,
  formatFileTree,
  generateWorkspace,
  getFrameworksForLanguages,
  LANGUAGES,
  MESSAGING,
  OBSERVABILITY_OPTIONS,
  PRESETS,
  recommendStack,
  TESTING_OPTIONS,
  type ArchitectureId,
  type AuthId,
  type CicdId,
  type ContainerId,
  type DatabaseId,
  type DesignPatternId,
  type FrameworkId,
  type LanguageId,
  type MessagingId,
  type ObservabilityId,
  type ProjectScale,
  type ProjectType,
  type TestingId,
  type WorkspaceBlueprint,
} from '@workspace-builder/core';
import { readBlueprintFile, writeWorkspaceToDisk } from '@workspace-builder/core/node';
import path from 'node:path';

function cancelGuard<T>(value: T | symbol): T {
  if (p.isCancel(value)) {
    p.cancel('Workspace generation cancelled.');
    process.exit(0);
  }
  return value;
}

export async function runInteractiveWizard(options?: { offline?: boolean }): Promise<void> {
  p.intro(pc.bgCyan(pc.black(' WorkspaceBuilder — Modern Architecture & Workspace Scaffolder ')));

  const startMode = cancelGuard(
    await p.select({
      message: 'How would you like to configure your workspace?',
      options: [
        { value: 'custom', label: 'Guided Interactive Flow', hint: 'Choose languages, architecture, patterns & infra step-by-step' },
        { value: 'preset', label: 'Start from a Curated Preset', hint: '8 battle-tested 2026 architectures' },
        { value: 'blueprint', label: 'Load Existing Blueprint File', hint: 'Import workspace.blueprint.json' },
      ],
    })
  );

  let blueprintInput: Partial<WorkspaceBlueprint>;

  if (startMode === 'blueprint') {
    const bpPath = cancelGuard(
      await p.text({
        message: 'Path to workspace.blueprint.json:',
        placeholder: './workspace.blueprint.json',
        validate: (v) => (!v?.trim() ? 'Please enter a valid file path' : undefined),
      })
    );
    blueprintInput = await readBlueprintFile(bpPath);
    const overrideName = cancelGuard(
      await p.text({
        message: 'Project name (leave empty to keep blueprint name):',
        defaultValue: blueprintInput.projectName,
        placeholder: blueprintInput.projectName,
      })
    );
    if (overrideName.trim()) blueprintInput.projectName = overrideName.trim();
  } else if (startMode === 'preset') {
    const presetId = cancelGuard(
      await p.select({
        message: 'Pick a production preset:',
        options: PRESETS.map((pr) => ({
          value: pr.id,
          label: pr.name,
          hint: pr.tagline,
        })),
      })
    );
    const preset = PRESETS.find((pr) => pr.id === presetId)!;
    const projectName = cancelGuard(
      await p.text({
        message: 'Project name:',
        placeholder: 'my-saas-platform',
        defaultValue: 'my-workspace',
      })
    );
    const domainsRaw = cancelGuard(
      await p.text({
        message: 'Domain modules to scaffold (comma-separated):',
        defaultValue: preset.blueprint.extras.sampleDomains.join(', '),
      })
    );
    blueprintInput = {
      ...preset.blueprint,
      projectName,
      extras: {
        ...preset.blueprint.extras,
        sampleDomains: domainsRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      },
    };
  } else {
    // Full Guided Interactive Flow
    const projectName = cancelGuard(
      await p.text({
        message: 'Project name:',
        placeholder: 'acme-platform',
        defaultValue: 'my-workspace',
      })
    );

    const description = cancelGuard(
      await p.text({
        message: 'Short project description:',
        placeholder: 'Scalable SaaS platform with clean boundaries',
        defaultValue: `${projectName} workspace`,
      })
    );

    const projectType = cancelGuard(
      await p.select<ProjectType>({
        message: 'Project type:',
        options: [
          { value: 'backend', label: 'Backend API / Service' },
          { value: 'frontend', label: 'Frontend Web Application' },
          { value: 'fullstack', label: 'Full-Stack Web Application' },
          { value: 'mobile', label: 'Cross-Platform Mobile App (Flutter)' },
          { value: 'polyglot-monorepo', label: 'Polyglot Monorepo (Multi-language Apps + Shared Packages)' },
          { value: 'cli', label: 'CLI Tool' },
          { value: 'library', label: 'Reusable SDK / Library' },
        ],
      })
    );

    const scale = cancelGuard(
      await p.select<ProjectScale>({
        message: 'Target scale (shapes architecture & resilience recommendations):',
        options: [
          { value: 'mvp', label: 'MVP / Prototype', hint: 'Fast iteration, low ceremony' },
          { value: 'startup', label: 'Startup / Growth (Recommended)', hint: 'Clean boundaries, ready to scale' },
          { value: 'enterprise', label: 'Enterprise / High-Scale', hint: 'Distributed resilience, K8s, IaC, full observability' },
        ],
      })
    );

    const languages = cancelGuard(
      await p.multiselect<LanguageId>({
        message: 'Select programming language(s):',
        options: LANGUAGES.map((l) => ({ value: l.id, label: l.name, hint: l.ecosystem })),
        initialValues: projectType === 'mobile' ? ['dart'] : ['typescript'],
        required: true,
      })
    );

    const availableFrameworks = getFrameworksForLanguages(languages);
    const frameworks = cancelGuard(
      await p.multiselect<FrameworkId>({
        message: 'Select framework(s):',
        options: availableFrameworks.map((fw) => ({
          value: fw.id,
          label: `${fw.name} (${fw.language})`,
          hint: fw.description,
        })),
        initialValues: availableFrameworks.length > 0 ? [availableFrameworks[0].id] : [],
        required: true,
      })
    );

    const recommendation = recommendStack({ projectType, scale });
    p.note(
      `${pc.cyan('Recommended Architecture:')} ${recommendation.architecture}\n${pc.cyan('Why:')} ${recommendation.rationale}`,
      'Smart Architecture Advisor'
    );

    const architecture = cancelGuard(
      await p.select<ArchitectureId>({
        message: 'Choose software architecture:',
        initialValue: recommendation.architecture,
        options: ARCHITECTURES.map((a) => ({
          value: a.id,
          label: `${a.name}${a.id === recommendation.architecture ? ' ★' : ''}`,
          hint: a.summary.slice(0, 88) + '...',
        })),
      })
    );

    const designPatterns = cancelGuard(
      await p.multiselect<DesignPatternId>({
        message: 'Select modern design patterns to scaffold with real starter code:',
        initialValues: recommendation.designPatterns,
        options: DESIGN_PATTERNS.map((dp) => ({
          value: dp.id,
          label: `${dp.name} [${dp.popularity}]`,
          hint: dp.solves,
        })),
        required: false,
      })
    );

    const databases = cancelGuard(
      await p.multiselect<DatabaseId>({
        message: 'Databases & Caching:',
        initialValues: projectType === 'frontend' ? [] : ['postgresql', 'redis'],
        options: DATABASES.map((d) => ({ value: d.id, label: d.name, hint: d.description })),
        required: false,
      })
    );

    const messaging = cancelGuard(
      await p.multiselect<MessagingId>({
        message: 'Message Broker / Async Queues (optional):',
        options: MESSAGING.map((m) => ({ value: m.id, label: m.name, hint: m.description })),
        required: false,
      })
    );

    const containers = cancelGuard(
      await p.multiselect<ContainerId>({
        message: 'Containerization & Infrastructure-as-Code:',
        initialValues: projectType === 'mobile' ? [] : ['docker'],
        options: CONTAINERS.map((c) => ({ value: c.id, label: c.name, hint: c.description })),
        required: false,
      })
    );

    const cicd = cancelGuard(
      await p.multiselect<CicdId>({
        message: 'CI/CD Pipeline:',
        initialValues: ['github-actions'],
        options: CICD_OPTIONS.map((c) => ({ value: c.id, label: c.name, hint: c.description })),
        required: false,
      })
    );

    const observability = cancelGuard(
      await p.multiselect<ObservabilityId>({
        message: 'Observability & Operations:',
        initialValues: ['structured-logging', 'healthchecks'],
        options: OBSERVABILITY_OPTIONS.map((o) => ({ value: o.id, label: o.name, hint: o.description })),
        required: false,
      })
    );

    const auth = cancelGuard(
      await p.select<AuthId>({
        message: 'Authentication strategy:',
        initialValue: 'jwt',
        options: AUTH_OPTIONS.map((a) => ({ value: a.id, label: a.name, hint: a.description })),
      })
    );

    const testing = cancelGuard(
      await p.multiselect<TestingId>({
        message: 'Testing layers:',
        initialValues: ['unit', 'integration'],
        options: TESTING_OPTIONS.map((t) => ({ value: t.id, label: t.name, hint: t.description })),
        required: false,
      })
    );

    const domainsRaw = cancelGuard(
      await p.text({
        message: 'Sample domain modules to generate (comma-separated):',
        defaultValue: 'users, orders',
      })
    );

    const resolveLatest = cancelGuard(
      await p.confirm({
        message: 'Fetch latest stable library versions live from registries (npm/PyPI/crates.io/pub.dev)?',
        initialValue: !options?.offline,
      })
    );

    blueprintInput = {
      projectName,
      description,
      projectType,
      scale,
      languages,
      frameworks,
      architecture,
      designPatterns,
      infrastructure: { databases, messaging, containers, cicd, observability, auth, testing },
      extras: {
        generateAdrs: true,
        generateArchitectureDocs: true,
        generateAiContext: true,
        resolveLatestVersions: resolveLatest,
        sampleDomains: domainsRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        includeSampleTests: testing.length > 0,
        license: 'MIT',
      },
    };
  }

  const s = p.spinner();
  s.start('Planning architecture, resolving latest library versions, and generating workspace...');
  const workspace = await generateWorkspace(blueprintInput, { offline: options?.offline });
  s.stop(`Generated ${workspace.stats.totalFiles} files across ${workspace.stats.totalDirectories} directories.`);

  if (workspace.advice.length > 0) {
    const adviceText = workspace.advice
      .map((item) => {
        const badge =
          item.severity === 'error'
            ? pc.red('✖ ERROR')
            : item.severity === 'warning'
              ? pc.yellow('▲ WARN')
              : pc.cyan('ℹ TIP');
        return `${badge} ${pc.bold(item.title)}\n  ${item.message}${item.suggestion ? `\n  → ${pc.green(item.suggestion)}` : ''}`;
      })
      .join('\n\n');
    p.note(adviceText, 'Architecture Compatibility Report');
  }

  p.note(formatFileTree(workspace.tree), 'Workspace Structure Preview');

  const outDirInput = cancelGuard(
    await p.text({
      message: 'Output directory to write workspace:',
      defaultValue: `./${workspace.blueprint.projectName}`,
    })
  );

  const confirmWrite = cancelGuard(
    await p.confirm({
      message: `Write ${workspace.stats.totalFiles} files to ${path.resolve(outDirInput)}?`,
      initialValue: true,
    })
  );

  if (!confirmWrite) {
    p.outro('Dry-run complete — no files were written.');
    return;
  }

  const result = await writeWorkspaceToDisk(workspace, outDirInput, { overwrite: false });
  p.outro(
    pc.green(
      `Done! Wrote ${result.writtenFiles.length} files to ${result.outputDir}${result.skippedFiles.length ? ` (${result.skippedFiles.length} existing files skipped)` : ''}.`
    )
  );
}
