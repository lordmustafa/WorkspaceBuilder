import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  normalizeBlueprint,
  type AuditCheck,
  type AuditReport,
  type GeneratedWorkspace,
  type WorkspaceBlueprint,
} from './types/index.js';

export interface WriteWorkspaceResult {
  outputDir: string;
  writtenFiles: string[];
  skippedFiles: string[];
}

/**
 * Safely writes a GeneratedWorkspace to disk, preventing path traversal and optionally respecting existing files.
 */
export async function writeWorkspaceToDisk(
  workspace: GeneratedWorkspace,
  targetDir: string,
  options?: { overwrite?: boolean }
): Promise<WriteWorkspaceResult> {
  const resolvedRoot = path.resolve(targetDir);
  await mkdir(resolvedRoot, { recursive: true });

  const writtenFiles: string[] = [];
  const skippedFiles: string[] = [];
  const overwrite = options?.overwrite ?? false;

  for (const file of workspace.files) {
    const dest = path.resolve(resolvedRoot, file.path);
    if (!dest.startsWith(resolvedRoot + path.sep) && dest !== resolvedRoot) {
      throw new Error(`Unsafe file path detected: ${file.path}`);
    }

    if (!overwrite && existsSync(dest)) {
      skippedFiles.push(file.path);
      continue;
    }

    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, file.content, 'utf8');
    writtenFiles.push(file.path);
  }

  return { outputDir: resolvedRoot, writtenFiles, skippedFiles };
}

export async function readBlueprintFile(filePath: string): Promise<WorkspaceBlueprint> {
  const raw = await readFile(path.resolve(filePath), 'utf8');
  const parsed = JSON.parse(raw) as Partial<WorkspaceBlueprint>;
  return normalizeBlueprint(parsed);
}

export async function writeBlueprintFile(filePath: string, blueprint: WorkspaceBlueprint): Promise<void> {
  const abs = path.resolve(filePath);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, JSON.stringify(blueprint, null, 2) + '\n', 'utf8');
}

async function listTopAndNestedHints(dir: string): Promise<Set<string>> {
  const found = new Set<string>();
  const walk = async (current: string, depth: number) => {
    if (depth > 3) return;
    let entries;
    try {
      entries = await readdir(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist' || entry.name === 'target') {
        continue;
      }
      const rel = path.relative(dir, path.join(current, entry.name)).replace(/\\/g, '/');
      found.add(rel);
      if (entry.isDirectory()) {
        await walk(path.join(current, entry.name), depth + 1);
      }
    }
  };
  await walk(dir, 0);
  return found;
}

/**
 * Audits an existing repository/workspace on disk and scores its structural, DevOps,
 * security, documentation, and AI-readiness health.
 */
export async function auditWorkspaceOnDisk(targetDir: string): Promise<AuditReport> {
  const resolved = path.resolve(targetDir);
  const entries = await listTopAndNestedHints(resolved);
  const has = (predicate: (p: string) => boolean) => [...entries].some(predicate);

  const detectedLanguages: string[] = [];
  if (has((p) => p.endsWith('package.json') || p.endsWith('tsconfig.json'))) detectedLanguages.push('TypeScript/JavaScript');
  if (has((p) => p.endsWith('pyproject.toml') || p.endsWith('requirements.txt'))) detectedLanguages.push('Python');
  if (has((p) => p.endsWith('go.mod'))) detectedLanguages.push('Go');
  if (has((p) => p.endsWith('Cargo.toml'))) detectedLanguages.push('Rust');
  if (has((p) => p.endsWith('pubspec.yaml'))) detectedLanguages.push('Dart/Flutter');
  if (has((p) => p.endsWith('.csproj'))) detectedLanguages.push('C#/.NET');
  if (has((p) => p.endsWith('pom.xml') || p.endsWith('build.gradle'))) detectedLanguages.push('Java');

  const detectedArchitectureHints: string[] = [];
  if (has((p) => p.includes('/modules/') || p.startsWith('src/modules'))) detectedArchitectureHints.push('Modular Monolith');
  if (has((p) => p.includes('/features/') || p.includes('entities/'))) detectedArchitectureHints.push('Vertical Slices / Feature-Sliced');
  if (has((p) => p.includes('/domain/') && p.includes('/infrastructure/'))) detectedArchitectureHints.push('Clean / DDD Architecture');
  if (has((p) => p.includes('/ports/') && p.includes('/adapters/'))) detectedArchitectureHints.push('Hexagonal Architecture');
  if (has((p) => p === 'pnpm-workspace.yaml' || p === 'turbo.json')) detectedArchitectureHints.push('Monorepo (Turborepo/pnpm)');

  const checks: AuditCheck[] = [
    {
      id: 'readme',
      name: 'Project Documentation (README.md)',
      category: 'docs',
      severity: 'critical',
      passed: has((p) => p.toLowerCase() === 'readme.md'),
      details: 'Root README.md onboarding guide.',
      recommendation: 'Add a root README.md explaining setup, stack, and scripts.',
    },
    {
      id: 'architecture-docs',
      name: 'Architecture Guide & ADRs',
      category: 'docs',
      severity: 'recommended',
      passed: has((p) => p.toLowerCase() === 'architecture.md' || p.startsWith('docs/adr')),
      details: 'Explicit architecture guide or Architecture Decision Records.',
      recommendation: 'Add ARCHITECTURE.md and docs/adr/ to preserve architectural decisions.',
    },
    {
      id: 'env-example',
      name: 'Environment Template (.env.example)',
      category: 'security',
      severity: 'critical',
      passed: has((p) => p === '.env.example' || p === '.env.sample'),
      details: 'Documented env template without leaking secrets.',
      recommendation: 'Add .env.example and validate env variables at startup.',
    },
    {
      id: 'gitignore',
      name: 'Git Hygiene (.gitignore)',
      category: 'security',
      severity: 'critical',
      passed: has((p) => p === '.gitignore'),
      details: 'Prevents committing build artifacts and secrets.',
      recommendation: 'Add a language-appropriate .gitignore.',
    },
    {
      id: 'editorconfig',
      name: 'Cross-IDE Formatting (.editorconfig)',
      category: 'quality',
      severity: 'nice-to-have',
      passed: has((p) => p === '.editorconfig'),
      details: 'Ensures consistent indentation and line endings across editors.',
      recommendation: 'Add .editorconfig at workspace root.',
    },
    {
      id: 'tests',
      name: 'Automated Test Suite',
      category: 'quality',
      severity: 'critical',
      passed: has((p) => p.includes('test') || p.includes('spec')),
      details: 'Presence of test directories or test files.',
      recommendation: 'Add unit/integration tests and wire them into CI.',
    },
    {
      id: 'ci-cd',
      name: 'CI/CD Pipeline',
      category: 'devops',
      severity: 'recommended',
      passed: has((p) => p.startsWith('.github/workflows/') || p === '.gitlab-ci.yml'),
      details: 'Automated verification on pull requests and pushes.',
      recommendation: 'Add .github/workflows/ci.yml or .gitlab-ci.yml.',
    },
    {
      id: 'containerization',
      name: 'Containerization (Docker)',
      category: 'devops',
      severity: 'recommended',
      passed: has((p) => p === 'Dockerfile' || p === 'docker-compose.yml'),
      details: 'Reproducible local and production runtime containers.',
      recommendation: 'Add a multi-stage Dockerfile and docker-compose.yml.',
    },
    {
      id: 'ai-context',
      name: 'AI Assistant Context (AGENTS.md / CLAUDE.md / .cursor/rules)',
      category: 'ai-readiness',
      severity: 'recommended',
      passed: has(
        (p) =>
          p === 'AGENTS.md' ||
          p === 'CLAUDE.md' ||
          p.startsWith('.cursor/rules') ||
          p === '.github/copilot-instructions.md'
      ),
      details: 'Guides AI coding assistants to obey your architecture & design patterns.',
      recommendation: 'Add AGENTS.md describing folder boundaries and required patterns.',
    },
    {
      id: 'blueprint',
      name: 'Portable Workspace Blueprint',
      category: 'structure',
      severity: 'nice-to-have',
      passed: has((p) => p === 'workspace.blueprint.json'),
      details: 'Machine-readable blueprint for consistent scaffolding across repositories.',
      recommendation: 'Save workspace.blueprint.json so teammates can replicate this setup.',
    },
  ];

  const weights = { critical: 15, recommended: 10, 'nice-to-have': 5 };
  const maxPoints = checks.reduce((acc, c) => acc + weights[c.severity], 0);
  const earned = checks.reduce((acc, c) => acc + (c.passed ? weights[c.severity] : 0), 0);
  const score = Math.round((earned / maxPoints) * 100);
  const grade: AuditReport['grade'] =
    score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 45 ? 'D' : 'F';

  const passedCount = checks.filter((c) => c.passed).length;

  return {
    targetDir: resolved,
    score,
    grade,
    detectedLanguages,
    detectedArchitectureHints,
    checks,
    summary: `Workspace health score: ${score}/100 (Grade ${grade}) — ${passedCount}/${checks.length} checks passed.`,
  };
}
