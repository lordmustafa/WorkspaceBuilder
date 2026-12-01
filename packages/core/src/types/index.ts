export type ProjectScale = 'mvp' | 'startup' | 'enterprise';

export type ProjectType =
  | 'backend'
  | 'frontend'
  | 'fullstack'
  | 'mobile'
  | 'polyglot-monorepo'
  | 'cli'
  | 'library';

export type LanguageId =
  | 'typescript'
  | 'python'
  | 'go'
  | 'rust'
  | 'dart'
  | 'csharp'
  | 'java';

export type FrameworkId =
  | 'nextjs'
  | 'react-vite'
  | 'nestjs'
  | 'hono'
  | 'fastify'
  | 'express'
  | 'fastapi'
  | 'django'
  | 'go-chi'
  | 'go-fiber'
  | 'rust-axum'
  | 'flutter'
  | 'dotnet-minimal'
  | 'spring-boot';

export type ArchitectureId =
  | 'modular-vertical-hybrid'
  | 'modular-monolith'
  | 'vertical-slice'
  | 'clean-architecture'
  | 'hexagonal'
  | 'feature-sliced-design'
  | 'microservices-eda'
  | 'ddd'
  | 'layered';

export type DesignPatternId =
  | 'result-pattern'
  | 'cqrs'
  | 'repository-uow'
  | 'dependency-injection'
  | 'strategy'
  | 'mediator'
  | 'decorator-middleware'
  | 'factory-builder'
  | 'specification'
  | 'domain-events'
  | 'transactional-outbox'
  | 'saga'
  | 'idempotency-key'
  | 'circuit-breaker'
  | 'bff-gateway'
  | 'atomic-design'
  | 'compound-components'
  | 'server-actions-optimistic'
  | 'state-machine'
  | 'bloc-riverpod-udf'
  | 'ai-provider-adapter'
  | 'schema-validation';

export type DatabaseId = 'postgresql' | 'mysql' | 'mongodb' | 'sqlite' | 'redis';
export type MessagingId = 'kafka' | 'rabbitmq' | 'bullmq' | 'nats';
export type ContainerId = 'docker' | 'kubernetes' | 'terraform';
export type CicdId = 'github-actions' | 'gitlab-ci';
export type ObservabilityId = 'opentelemetry' | 'structured-logging' | 'healthchecks';
export type AuthId = 'jwt' | 'oauth2' | 'session' | 'none';
export type TestingId = 'unit' | 'integration' | 'e2e';

export type PackageRegistry = 'npm' | 'pypi' | 'crates' | 'pubdev' | 'go' | 'nuget' | 'maven';

export interface PackageRef {
  name: string;
  registry: PackageRegistry;
  fallbackVersion: string;
  dev?: boolean;
  purpose: string;
}

export interface LanguageDefinition {
  id: LanguageId;
  name: string;
  nameAr: string;
  ecosystem: string;
  packageManager: string;
  fileExtension: string;
  registry: PackageRegistry;
  description: string;
  descriptionAr: string;
  bestFor: ProjectType[];
}

export interface FrameworkDefinition {
  id: FrameworkId;
  name: string;
  language: LanguageId;
  category: 'frontend' | 'backend' | 'fullstack' | 'mobile';
  description: string;
  descriptionAr: string;
  defaultPort: number;
  dependencies: PackageRef[];
  recommendedArchitectures: ArchitectureId[];
}

export interface ArchitectureDefinition {
  id: ArchitectureId;
  name: string;
  nameAr: string;
  scope: 'macro' | 'micro' | 'macro+micro' | 'frontend';
  popularityRank: number;
  summary: string;
  summaryAr: string;
  pros: string[];
  tradeoffs: string[];
  bestForProjectTypes: ProjectType[];
  recommendedScales: ProjectScale[];
  dependencyRules: string[];
  recommendedPatterns: DesignPatternId[];
}

export type PatternCategory =
  | 'backend-domain'
  | 'distributed-resilience'
  | 'frontend-mobile'
  | 'ai-tooling';

export interface DesignPatternDefinition {
  id: DesignPatternId;
  name: string;
  nameAr: string;
  category: PatternCategory;
  popularity: 'essential' | 'high' | 'specialized';
  complexity: 'low' | 'medium' | 'high';
  summary: string;
  summaryAr: string;
  solves: string;
  bestForProjectTypes: ProjectType[];
  recommendedScales: ProjectScale[];
  requiresMessaging?: boolean;
}

export interface InfrastructureConfig {
  databases: DatabaseId[];
  messaging: MessagingId[];
  containers: ContainerId[];
  cicd: CicdId[];
  observability: ObservabilityId[];
  auth: AuthId;
  testing: TestingId[];
}

export interface ExtrasConfig {
  generateAdrs: boolean;
  generateArchitectureDocs: boolean;
  generateAiContext: boolean;
  resolveLatestVersions: boolean;
  sampleDomains: string[];
  includeSampleTests: boolean;
  license: 'MIT' | 'Apache-2.0' | 'Proprietary';
}

export interface WorkspaceBlueprint {
  schemaVersion: '1.0.0';
  projectName: string;
  description: string;
  projectType: ProjectType;
  scale: ProjectScale;
  languages: LanguageId[];
  frameworks: FrameworkId[];
  architecture: ArchitectureId;
  designPatterns: DesignPatternId[];
  infrastructure: InfrastructureConfig;
  extras: ExtrasConfig;
}

export interface PresetDefinition {
  id: string;
  name: string;
  nameAr: string;
  tagline: string;
  taglineAr: string;
  tags: string[];
  blueprint: Omit<WorkspaceBlueprint, 'projectName' | 'description'>;
}

export type AdviceSeverity = 'error' | 'warning' | 'tip';

export interface AdviceItem {
  code: string;
  severity: AdviceSeverity;
  title: string;
  message: string;
  suggestion?: string;
}

export type GeneratedFileCategory =
  | 'architecture'
  | 'pattern'
  | 'config'
  | 'infrastructure'
  | 'ci-cd'
  | 'documentation'
  | 'ai-context'
  | 'test';

export interface GeneratedFile {
  path: string;
  content: string;
  category: GeneratedFileCategory;
  description: string;
}

export interface FileTreeNode {
  name: string;
  path: string;
  type: 'directory' | 'file';
  category?: GeneratedFileCategory;
  children?: FileTreeNode[];
}

export interface GenerateOptions {
  /** Override live version lookup even if blueprint.extras.resolveLatestVersions is true */
  offline?: boolean;
  /** Custom fetch implementation for testing or proxying */
  fetchFn?: typeof fetch;
  /** Timeout per registry request in milliseconds */
  registryTimeoutMs?: number;
}

export interface GeneratedWorkspace {
  blueprint: WorkspaceBlueprint;
  files: GeneratedFile[];
  tree: FileTreeNode;
  advice: AdviceItem[];
  resolvedVersions: Record<string, { version: string; source: 'live' | 'fallback'; registry: PackageRegistry }>;
  stats: {
    totalFiles: number;
    totalDirectories: number;
    byCategory: Record<GeneratedFileCategory, number>;
  };
}

export interface AuditCheck {
  id: string;
  name: string;
  category: 'structure' | 'devops' | 'quality' | 'docs' | 'security' | 'ai-readiness';
  passed: boolean;
  severity: 'critical' | 'recommended' | 'nice-to-have';
  details: string;
  recommendation?: string;
}

export interface AuditReport {
  targetDir: string;
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  detectedLanguages: string[];
  detectedArchitectureHints: string[];
  checks: AuditCheck[];
  summary: string;
}

export function sanitizeProjectName(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'my-workspace';
}

export function normalizeBlueprint(partial: Partial<WorkspaceBlueprint>): WorkspaceBlueprint {
  const projectName = sanitizeProjectName(partial.projectName || 'my-workspace');
  const languages: LanguageId[] =
    partial.languages && partial.languages.length > 0 ? [...new Set(partial.languages)] : ['typescript'];
  const frameworks: FrameworkId[] =
    partial.frameworks && partial.frameworks.length > 0 ? [...new Set(partial.frameworks)] : ['hono'];

  const sampleDomains =
    partial.extras?.sampleDomains && partial.extras.sampleDomains.length > 0
      ? partial.extras.sampleDomains
          .map((d) => d.trim().toLowerCase().replace(/[^a-z0-9-]/g, ''))
          .filter(Boolean)
      : ['users', 'orders'];

  return {
    schemaVersion: '1.0.0',
    projectName,
    description:
      partial.description?.trim() ||
      `${projectName} — generated with WorkspaceBuilder using modern architecture and design patterns.`,
    projectType: partial.projectType || 'backend',
    scale: partial.scale || 'startup',
    languages,
    frameworks,
    architecture: partial.architecture || 'modular-vertical-hybrid',
    designPatterns:
      partial.designPatterns && partial.designPatterns.length > 0
        ? [...new Set(partial.designPatterns)]
        : ['result-pattern', 'dependency-injection', 'schema-validation'],
    infrastructure: {
      databases: partial.infrastructure?.databases ? [...new Set(partial.infrastructure.databases)] : ['postgresql'],
      messaging: partial.infrastructure?.messaging ? [...new Set(partial.infrastructure.messaging)] : [],
      containers: partial.infrastructure?.containers ? [...new Set(partial.infrastructure.containers)] : ['docker'],
      cicd: partial.infrastructure?.cicd ? [...new Set(partial.infrastructure.cicd)] : ['github-actions'],
      observability: partial.infrastructure?.observability
        ? [...new Set(partial.infrastructure.observability)]
        : ['structured-logging', 'healthchecks'],
      auth: partial.infrastructure?.auth || 'jwt',
      testing: partial.infrastructure?.testing ? [...new Set(partial.infrastructure.testing)] : ['unit', 'integration'],
    },
    extras: {
      generateAdrs: partial.extras?.generateAdrs ?? true,
      generateArchitectureDocs: partial.extras?.generateArchitectureDocs ?? true,
      generateAiContext: partial.extras?.generateAiContext ?? true,
      resolveLatestVersions: partial.extras?.resolveLatestVersions ?? true,
      sampleDomains: [...new Set(sampleDomains)],
      includeSampleTests: partial.extras?.includeSampleTests ?? true,
      license: partial.extras?.license || 'MIT',
    },
  };
}
