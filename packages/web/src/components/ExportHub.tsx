import React, { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Download,
  FileJson,
  ShieldCheck,
  Terminal,
  Upload,
} from 'lucide-react';
import { buildCliCommand, type GeneratedWorkspace, type WorkspaceBlueprint } from '@workspace-builder/core';
import { UI_TEXT, type Locale } from '../i18n';

interface ExportHubProps {
  blueprint: WorkspaceBlueprint;
  workspace: GeneratedWorkspace | null;
  locale: Locale;
  onDownloadZip: () => void;
  onExportJson: () => void;
  onImportJson: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

type AiTab = 'gemini' | 'openai' | 'anthropic' | 'ollama' | 'mcp';

export function ExportHub({
  blueprint,
  workspace,
  locale,
  onDownloadZip,
  onExportJson,
  onImportJson,
}: ExportHubProps) {
  const t = UI_TEXT[locale];
  const [aiTab, setAiTab] = useState<AiTab>('gemini');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cliCmd = buildCliCommand(blueprint);

  const promptSample = `Build ${blueprint.projectName} (${blueprint.projectType}, ${blueprint.scale}) using ${blueprint.languages.join(', ')} + ${blueprint.frameworks.join(', ')}, ${blueprint.architecture} architecture, and domains: ${blueprint.extras.sampleDomains.join(', ')}`;

  const aiSnippetMap: Record<AiTab, string> = {
    gemini: `GEMINI_API_KEY="your-key" npx workspace-ai generate "${promptSample}" \\\n  --provider gemini --model gemini-2.5-flash --out ./${blueprint.projectName}`,
    openai: `OPENAI_API_KEY="your-key" npx workspace-ai generate "${promptSample}" \\\n  --provider openai --model gpt-4o-mini --out ./${blueprint.projectName}`,
    anthropic: `ANTHROPIC_API_KEY="your-key" npx workspace-ai generate "${promptSample}" \\\n  --provider anthropic --model claude-sonnet-4-20250514 --out ./${blueprint.projectName}`,
    ollama: `# 100% Local & Offline via Ollama\nnpx workspace-ai generate "${promptSample}" \\\n  --provider ollama --model qwen2.5-coder:7b --out ./${blueprint.projectName}`,
    mcp: JSON.stringify(
      {
        mcpServers: {
          'workspace-builder': {
            command: 'npx',
            args: ['-y', '@workspace-builder/ai-plugin', 'mcp'],
          },
        },
      },
      null,
      2
    ),
  };

  async function copyText(key: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Top 2 Action Cards: ZIP & Blueprint JSON */}
      <div className="cards-grid-2">
        <div className="canvas-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <h3 className="section-title" style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Download size={18} color="#818cf8" /> {t.zipCardTitle}
            </h3>
            <p className="section-desc">{t.zipCardDesc}</p>
          </div>
          <button className="btn btn-primary" style={{ paddingBlock: 11 }} onClick={onDownloadZip}>
            <Download size={16} /> {t.downloadZip} ({workspace?.stats.totalFiles ?? 0} {t.filesCount})
          </button>
        </div>

        <div className="canvas-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <h3 className="section-title" style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileJson size={18} color="#10b981" /> {t.blueprintCardTitle}
            </h3>
            <p className="section-desc">{t.blueprintCardDesc}</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn" style={{ flex: 1 }} onClick={onExportJson}>
              <Download size={15} /> {t.exportJson}
            </button>
            <label className="btn" style={{ flex: 1 }}>
              <Upload size={15} /> {t.importJson}
              <input type="file" accept=".json" hidden onChange={onImportJson} />
            </label>
          </div>
        </div>
      </div>

      {/* Compatibility Advisor Health Card */}
      {workspace && workspace.advice.length > 0 && (
        <div className="canvas-card">
          <h3 className="section-title" style={{ fontSize: 17, marginBlockEnd: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={19} color="#10b981" /> {t.advisorTitle}
          </h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {workspace.advice.map((item) => (
              <div
                key={item.code}
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBlockEnd: 4 }}>
                  <span
                    className={`badge ${
                      item.severity === 'error'
                        ? 'badge-rose'
                        : item.severity === 'warning'
                          ? 'badge-amber'
                          : 'badge-emerald'
                    }`}
                  >
                    {item.severity.toUpperCase()}
                  </span>
                  <strong style={{ fontSize: 13.5 }}>{item.title}</strong>
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', unicodeBidi: 'plaintext' }}>
                  {item.message}
                </div>
                {item.suggestion && (
                  <div style={{ fontSize: 12.5, color: '#6ee7b7', marginBlockStart: 5, unicodeBidi: 'plaintext' }}>
                    → {item.suggestion}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CLI Command Card */}
      <div className="canvas-card">
        <div className="section-header" style={{ marginBlockEnd: 12 }}>
          <div>
            <h3 className="section-title" style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Terminal size={18} color="#818cf8" /> {t.cliCardTitle}
            </h3>
            <p className="section-desc">{t.cliCardDesc}</p>
          </div>
          <button className="btn" onClick={() => copyText('cli', cliCmd)}>
            {copiedKey === 'cli' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
            {copiedKey === 'cli' ? t.copied : t.copyCmd}
          </button>
        </div>
        <pre className="cmd-block">{cliCmd}</pre>
      </div>

      {/* Standalone AI Plugin & MCP Card */}
      <div className="canvas-card">
        <div className="section-header" style={{ marginBlockEnd: 12 }}>
          <div>
            <h3 className="section-title" style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bot size={18} color="#06b6d4" /> {t.aiCardTitle}
            </h3>
            <p className="section-desc">{t.aiCardDesc}</p>
          </div>
          <button className="btn" onClick={() => copyText('ai', aiSnippetMap[aiTab])}>
            {copiedKey === 'ai' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
            {copiedKey === 'ai' ? t.copied : t.copyCmd}
          </button>
        </div>

        <div className="pill-bar" style={{ marginBlockEnd: 12 }}>
          {(
            [
              ['gemini', 'Google Gemini'],
              ['openai', 'OpenAI / OpenRouter'],
              ['anthropic', 'Anthropic Claude'],
              ['ollama', 'Ollama (Local)'],
              ['mcp', 'MCP Server JSON'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              className={`filter-pill ${aiTab === id ? 'active' : ''}`}
              onClick={() => setAiTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <pre className="cmd-block">{aiSnippetMap[aiTab]}</pre>
      </div>
    </div>
  );
}
