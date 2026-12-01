import { adviseBlueprint } from './advisor/index.js';
import { getFrameworkById } from './catalog/languages.js';
import { generateArchitectureFiles } from './generators/architectures.js';
import { generateDocumentationFiles } from './generators/docs.js';
import { generateInfrastructureFiles } from './generators/infrastructure.js';
import {
  normalizeBlueprint,
  type FileTreeNode,
  type GeneratedFile,
  type GeneratedFileCategory,
  type GeneratedWorkspace,
  type GenerateOptions,
  type PackageRef,
  type WorkspaceBlueprint,
} from './types/index.js';
import { resolveLatestVersions } from './versions/resolver.js';

export function buildFileTree(rootName: string, files: GeneratedFile[]): FileTreeNode {
  const root: FileTreeNode = { name: rootName, path: '', type: 'directory', children: [] };

  for (const file of files) {
    const segments = file.path.split('/').filter(Boolean);
    let current = root;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const isFile = i === segments.length - 1;
      const currentPath = segments.slice(0, i + 1).join('/');

      if (!current.children) current.children = [];
      let next = current.children.find((c) => c.name === seg);

      if (!next) {
        next = isFile
          ? { name: seg, path: currentPath, type: 'file', category: file.category }
          : { name: seg, path: currentPath, type: 'directory', children: [] };
        current.children.push(next);
      }
      current = next;
    }
  }

  const sortTree = (node: FileTreeNode): void => {
    if (!node.children) return;
    node.children.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const child of node.children) sortTree(child);
  };
  sortTree(root);

  return root;
}

export function formatFileTree(node: FileTreeNode, prefix = '', isRoot = true): string {
  const lines: string[] = [];
  if (isRoot) {
    lines.push(`${node.name}/`);
  }
  const children = node.children ?? [];
  children.forEach((child, idx) => {
    const isLast = idx === children.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    const label = child.type === 'directory' ? `${child.name}/` : child.name;
    lines.push(`${prefix}${connector}${label}`);
    if (child.type === 'directory' && child.children && child.children.length > 0) {
      const nextPrefix = prefix + (isLast ? '    ' : '│   ');
      lines.push(formatFileTree(child, nextPrefix, false));
    }
  });
  return lines.join('\n');
}

function countDirectories(node: FileTreeNode): number {
  let count = 0;
  for (const child of node.children ?? []) {
    if (child.type === 'directory') {
      count += 1 + countDirectories(child);
    }
  }
  return count;
}

export function buildCliCommand(blueprint: WorkspaceBlueprint): string {
  const parts = [
    `npx workspace-builder create ${blueprint.projectName}`,
    `--type ${blueprint.projectType}`,
    `--scale ${blueprint.scale}`,
    `--lang ${blueprint.languages.join(',')}`,
    `--framework ${blueprint.frameworks.join(',')}`,
    `--arch ${blueprint.architecture}`,
    `--patterns ${blueprint.designPatterns.join(',')}`,
  ];
  if (blueprint.infrastructure.databases.length > 0) {
    parts.push(`--db ${blueprint.infrastructure.databases.join(',')}`);
  }
  if (blueprint.infrastructure.messaging.length > 0) {
    parts.push(`--messaging ${blueprint.infrastructure.messaging.join(',')}`);
  }
  if (blueprint.extras.sampleDomains.length > 0) {
    parts.push(`--domains ${blueprint.extras.sampleDomains.join(',')}`);
  }
  return parts.join(' ');
}

/**
 * Main WorkspaceBuilder generation orchestrator.
 * Pure & browser-compatible: produces a full virtual workspace with live latest versions,
 * architecture layout, pattern starter code, infrastructure, ADRs, and AI context rules.
 */
export async function generateWorkspace(
  input: Partial<WorkspaceBlueprint>,
  options?: GenerateOptions
): Promise<GeneratedWorkspace> {
  const blueprint = normalizeBlueprint(input);
  const advice = adviseBlueprint(blueprint);

  // Collect all packages to resolve
  const packages: PackageRef[] = [];
  for (const fwId of blueprint.frameworks) {
    const fw = getFrameworkById(fwId);
    if (fw) packages.push(...fw.dependencies);
  }
  if (blueprint.projectType === 'polyglot-monorepo' || blueprint.languages.length > 1) {
    packages.push({
      name: 'turbo',
      registry: 'npm',
      fallbackVersion: '2.4.2',
      dev: true,
      purpose: 'Monorepo task orchestrator',
    });
  }

  const resolvedVersions = await resolveLatestVersions(packages, {
    offline: options?.offline || !blueprint.extras.resolveLatestVersions,
    fetchFn: options?.fetchFn,
    timeoutMs: options?.registryTimeoutMs,
  });

  // Deduplicate files by normalized path (later wins)
  const fileMap = new Map<string, GeneratedFile>();
  const allFiles = [
    ...generateArchitectureFiles(blueprint, resolvedVersions),
    ...generateInfrastructureFiles(blueprint),
    ...generateDocumentationFiles(blueprint),
  ];

  for (const file of allFiles) {
    const cleanPath = file.path.replace(/^\/+/, '').replace(/\/+/g, '/');
    fileMap.set(cleanPath, { ...file, path: cleanPath });
  }

  const files = [...fileMap.values()].sort((a, b) => a.path.localeCompare(b.path));
  const tree = buildFileTree(blueprint.projectName, files);

  const byCategory: Record<GeneratedFileCategory, number> = {
    architecture: 0,
    pattern: 0,
    config: 0,
    infrastructure: 0,
    'ci-cd': 0,
    documentation: 0,
    'ai-context': 0,
    test: 0,
  };
  for (const file of files) {
    byCategory[file.category] = (byCategory[file.category] ?? 0) + 1;
  }

  return {
    blueprint,
    files,
    tree,
    advice,
    resolvedVersions,
    stats: {
      totalFiles: files.length,
      totalDirectories: countDirectories(tree),
      byCategory,
    },
  };
}
