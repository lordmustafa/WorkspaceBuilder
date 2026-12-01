import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  adviseBlueprint,
  ARCHITECTURES,
  buildCliCommand,
  DESIGN_PATTERNS,
  formatFileTree,
  FRAMEWORKS,
  generateWorkspace,
  LANGUAGES,
  PRESETS,
  recommendStack,
  resolveLatestVersions,
} from '../src/index.js';
import { auditWorkspaceOnDisk, writeWorkspaceToDisk } from '../src/node.js';

describe('@workspace-builder/core', () => {
  it('exposes complete curated catalogs', () => {
    expect(LANGUAGES.length).toBeGreaterThanOrEqual(7);
    expect(FRAMEWORKS.length).toBeGreaterThanOrEqual(14);
    expect(ARCHITECTURES.length).toBe(9);
    expect(DESIGN_PATTERNS.length).toBe(22);
    expect(PRESETS.length).toBe(8);
  });

  it('warns on over-engineered MVP microservices and mismatched FSD backend', () => {
    const mvpAdvice = adviseBlueprint({
      schemaVersion: '1.0.0',
      projectName: 'quick-mvp',
      description: 'test',
      projectType: 'backend',
      scale: 'mvp',
      languages: ['typescript'],
      frameworks: ['hono'],
      architecture: 'microservices-eda',
      designPatterns: ['saga'],
      infrastructure: {
        databases: ['postgresql'],
        messaging: [],
        containers: ['docker'],
        cicd: ['github-actions'],
        observability: ['healthchecks'],
        auth: 'jwt',
        testing: ['unit'],
      },
      extras: {
        generateAdrs: true,
        generateArchitectureDocs: true,
        generateAiContext: true,
        resolveLatestVersions: false,
        sampleDomains: ['users'],
        includeSampleTests: true,
        license: 'MIT',
      },
    });

    expect(mvpAdvice.some((a) => a.code === 'OVERENGINEERING_MICROSERVICES_MVP')).toBe(true);
    expect(mvpAdvice.some((a) => a.code === 'PATTERN_NEEDS_MESSAGING_SAGA')).toBe(true);
  });

  it('recommends sensible defaults by projectType and scale', () => {
    const fe = recommendStack({ projectType: 'frontend', scale: 'startup' });
    expect(fe.architecture).toBe('feature-sliced-design');

    const be = recommendStack({ projectType: 'backend', scale: 'startup' });
    expect(be.architecture).toBe('modular-vertical-hybrid');

    const mob = recommendStack({ projectType: 'mobile', scale: 'startup' });
    expect(mob.architecture).toBe('clean-architecture');
  });

  it('resolves live versions via custom fetch and falls back cleanly on errors', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('registry.npmjs.org/hono')) {
        return new Response(JSON.stringify({ version: '9.9.9' }), { status: 200 });
      }
      return new Response('err', { status: 500 });
    };

    const resolved = await resolveLatestVersions(
      [
        { name: 'hono', registry: 'npm', fallbackVersion: '4.7.2', purpose: 'router' },
        { name: 'fastapi', registry: 'pypi', fallbackVersion: '0.115.8', purpose: 'api' },
      ],
      { fetchFn: mockFetch }
    );

    expect(resolved.hono.version).toBe('9.9.9');
    expect(resolved.hono.source).toBe('live');
    expect(resolved.fastapi.version).toBe('0.115.8');
    expect(resolved.fastapi.source).toBe('fallback');
  });

  it('generates every built-in preset cleanly with real starter code, docs, and AI rules', async () => {
    for (const preset of PRESETS) {
      const ws = await generateWorkspace(
        { ...preset.blueprint, projectName: `demo-${preset.id}` },
        { offline: true }
      );
      expect(ws.files.length).toBeGreaterThan(8);
      expect(ws.files.some((f) => f.path === 'README.md')).toBe(true);
      expect(ws.files.some((f) => f.path === 'ARCHITECTURE.md')).toBe(true);
      expect(ws.files.some((f) => f.path === 'AGENTS.md')).toBe(true);
      expect(ws.files.some((f) => f.path === 'workspace.blueprint.json')).toBe(true);

      const formattedTree = formatFileTree(ws.tree);
      expect(formattedTree).toContain(`demo-${preset.id}/`);
    }
  });

  it('writes a generated workspace to disk and achieves an A grade on workspace audit', async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'wb-test-'));
    try {
      const preset = PRESETS[0];
      const ws = await generateWorkspace(
        { ...preset.blueprint, projectName: 'saas-demo' },
        { offline: true }
      );
      const outDir = path.join(tmpDir, 'saas-demo');
      const written = await writeWorkspaceToDisk(ws, outDir);
      expect(written.writtenFiles.length).toBe(ws.files.length);

      const report = await auditWorkspaceOnDisk(outDir);
      expect(report.grade).toBe('A');
      expect(report.score).toBe(100);
      expect(report.detectedLanguages).toContain('TypeScript/JavaScript');

      const cmd = buildCliCommand(ws.blueprint);
      expect(cmd).toContain('npx workspace-builder create saas-demo');
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });
});
