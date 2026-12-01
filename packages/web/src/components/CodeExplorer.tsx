import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  Folder,
  FolderOpen,
  Search,
} from 'lucide-react';
import type { FileTreeNode, GeneratedWorkspace } from '@workspace-builder/core';
import { UI_TEXT, type Locale } from '../i18n';

interface CodeExplorerProps {
  workspace: GeneratedWorkspace | null;
  locale: Locale;
  selectedPath: string;
  onSelectPath: (path: string) => void;
}

function TreeBranch({
  node,
  depth,
  selectedPath,
  collapsed,
  onToggleDir,
  onSelectFile,
}: {
  node: FileTreeNode;
  depth: number;
  selectedPath: string;
  collapsed: Record<string, boolean>;
  onToggleDir: (dirPath: string) => void;
  onSelectFile: (filePath: string) => void;
}) {
  if (node.type === 'file') {
    const isActive = node.path === selectedPath;
    return (
      <button
        className={`tree-row ${isActive ? 'active' : ''}`}
        style={{ paddingLeft: `${depth * 14 + 10}px` }}
        onClick={() => onSelectFile(node.path)}
        title={node.path}
      >
        <FileCode2 size={14} style={{ flexShrink: 0, color: isActive ? '#818cf8' : '#64748b' }} />
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {node.name}
        </span>
      </button>
    );
  }

  const key = node.path || '__root__';
  const isCollapsed = Boolean(collapsed[key]);

  return (
    <div>
      {node.path !== '' && (
        <button
          className="tree-row"
          style={{ paddingLeft: `${depth * 14 + 6}px`, fontWeight: 600, color: '#cbd5e1' }}
          onClick={() => onToggleDir(key)}
        >
          {isCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
          {isCollapsed ? (
            <Folder size={14} color="#818cf8" style={{ flexShrink: 0 }} />
          ) : (
            <FolderOpen size={14} color="#818cf8" style={{ flexShrink: 0 }} />
          )}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {node.name}
          </span>
        </button>
      )}
      {!isCollapsed &&
        node.children?.map((child) => (
          <TreeBranch
            key={child.path || child.name}
            node={child}
            depth={node.path === '' ? 0 : depth + 1}
            selectedPath={selectedPath}
            collapsed={collapsed}
            onToggleDir={onToggleDir}
            onSelectFile={onSelectFile}
          />
        ))}
    </div>
  );
}

export function CodeExplorer({ workspace, locale, selectedPath, onSelectPath }: CodeExplorerProps) {
  const t = UI_TEXT[locale];
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    if (!workspace) return [];
    if (!query.trim()) return workspace.files;
    const q = query.trim().toLowerCase();
    return workspace.files.filter((f) => f.path.toLowerCase().includes(q));
  }, [workspace, query]);

  const activeFile = useMemo(
    () => workspace?.files.find((f) => f.path === selectedPath) ?? workspace?.files[0] ?? null,
    [workspace, selectedPath]
  );

  const numberedLines = useMemo(() => {
    if (!activeFile) return [];
    return activeFile.content.replace(/\n$/, '').split('\n');
  }, [activeFile]);

  async function copyContent() {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (!workspace) return null;

  return (
    <div className="ide-shell">
      {/* Left File Tree Sidebar (always LTR for clean code paths) */}
      <aside className="ide-sidebar" dir="ltr">
        <div style={{ padding: '12px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }}
            />
            <input
              className="text-input"
              style={{ paddingLeft: 32, paddingBlock: 7, fontSize: 12.5 }}
              placeholder={t.explorerSearch}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 8,
              fontSize: 11.5,
              color: 'var(--text-muted)',
            }}
          >
            <span>{workspace.blueprint.projectName}/</span>
            <span>
              {workspace.stats.totalFiles} {t.filesCount} • {workspace.stats.totalDirectories} {t.dirsCount}
            </span>
          </div>
        </div>

        <div className="ide-tree-scroll">
          {query.trim() ? (
            filteredFiles.map((f) => (
              <button
                key={f.path}
                className={`tree-row ${activeFile?.path === f.path ? 'active' : ''}`}
                onClick={() => onSelectPath(f.path)}
              >
                <FileCode2 size={14} style={{ flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {f.path}
                </span>
              </button>
            ))
          ) : (
            <TreeBranch
              node={workspace.tree}
              depth={0}
              selectedPath={activeFile?.path ?? ''}
              collapsed={collapsed}
              onToggleDir={(key) => setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }))}
              onSelectFile={onSelectPath}
            />
          )}
        </div>
      </aside>

      {/* Right Code Viewer */}
      <main className="ide-main">
        {activeFile && (
          <>
            <div className="ide-header">
              <div style={{ display: 'grid', gap: 2 }}>
                <div
                  dir="ltr"
                  style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: 13,
                    fontWeight: 600,
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <FileCode2 size={15} color="#818cf8" />
                  {activeFile.path}
                  <span className="badge badge-brand">{activeFile.category}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{activeFile.description}</div>
              </div>

              <button className="btn" onClick={copyContent}>
                {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                {copied ? t.copied : t.copyFile}
              </button>
            </div>

            <pre className="code-scroll">
              {numberedLines.map((line, i) => (
                <div key={i} style={{ display: 'flex', gap: 16 }}>
                  <span
                    style={{
                      userSelect: 'none',
                      width: 34,
                      textAlign: 'right',
                      color: '#475569',
                      flexShrink: 0,
                    }}
                  >
                    {i + 1}
                  </span>
                  <span style={{ whiteSpace: 'pre' }}>{line || ' '}</span>
                </div>
              ))}
            </pre>
          </>
        )}
      </main>
    </div>
  );
}
