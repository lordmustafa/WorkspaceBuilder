import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { generateWorkspace, PRESETS } from '@workspace-builder/core';
import { UI_TEXT } from '../src/i18n.js';

describe('@workspace-builder/web', () => {
  it('maintains 100% parity between Arabic and English UI translation keys', () => {
    const arKeys = Object.keys(UI_TEXT.ar).sort();
    const enKeys = Object.keys(UI_TEXT.en).sort();
    expect(arKeys).toEqual(enKeys);
    for (const key of arKeys) {
      expect(UI_TEXT.ar[key as keyof typeof UI_TEXT.ar].length).toBeGreaterThan(0);
      expect(UI_TEXT.en[key as keyof typeof UI_TEXT.en].length).toBeGreaterThan(0);
    }
  });

  it('packages generated workspace files cleanly into a valid ZIP archive', async () => {
    const ws = await generateWorkspace(
      { ...PRESETS[1].blueprint, projectName: 'nextjs-fsd-demo' },
      { offline: true }
    );

    const zip = new JSZip();
    const root = zip.folder(ws.blueprint.projectName)!;
    for (const f of ws.files) {
      root.file(f.path, f.content);
    }

    const buffer = await zip.generateAsync({ type: 'uint8array' });
    expect(buffer.byteLength).toBeGreaterThan(1000);

    const reloaded = await JSZip.loadAsync(buffer);
    expect(reloaded.file('nextjs-fsd-demo/ARCHITECTURE.md')).not.toBeNull();
    expect(reloaded.file('nextjs-fsd-demo/src/pages/home/ui/HomePage.tsx')).not.toBeNull();
  });
});
