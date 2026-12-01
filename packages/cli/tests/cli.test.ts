import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);
const cliEntry = path.resolve(__dirname, '../dist/index.js');

describe('@workspace-builder/cli', () => {
  it('lists all 8 presets cleanly', async () => {
    const { stdout } = await execFileAsync(process.execPath, [cliEntry, 'presets']);
    expect(stdout).toContain('saas-modular-monolith');
    expect(stdout).toContain('polyglot-enterprise-monorepo');
  });

  it('lists architectures and patterns in catalog', async () => {
    const { stdout } = await execFileAsync(process.execPath, [cliEntry, 'catalog', 'architectures']);
    expect(stdout).toContain('modular-vertical-hybrid');
    expect(stdout).toContain('feature-sliced-design');
  });

  it('creates a workspace on disk via CLI flags and passes audit with 100/100 Grade A', async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'wb-cli-e2e-'));
    try {
      const target = path.join(tmpDir, 'fintech-api');
      const { stdout: createOut } = await execFileAsync(process.execPath, [
        cliEntry,
        'create',
        'fintech-api',
        '--preset',
        'go-hexagonal-api',
        '--domains',
        'accounts,transfers',
        '--out',
        target,
        '--offline',
      ]);
      expect(createOut).toContain('Created');

      const { stdout: auditOut } = await execFileAsync(process.execPath, [cliEntry, 'audit', target]);
      expect(auditOut).toContain('100/100 (Grade A)');
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });
});
