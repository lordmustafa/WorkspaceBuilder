import { getFrameworkById } from '../catalog/languages.js';
import type {
  ArchitectureId,
  FrameworkId,
  GeneratedFile,
  WorkspaceBlueprint,
} from '../types/index.js';
import type { ResolvedPackageVersion } from '../versions/resolver.js';
import { generatePatternFiles } from './patterns.js';

function pascal(input: string): string {
  return input
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('');
}

function versionFor(
  versions: Record<string, ResolvedPackageVersion>,
  pkg: string,
  fallback: string
): string {
  return versions[pkg]?.version ?? fallback;
}

function generateTypeScriptApp(
  blueprint: WorkspaceBlueprint,
  frameworkId: FrameworkId,
  rootPrefix: string,
  versions: Record<string, ResolvedPackageVersion>
): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const p = (rel: string) => (rootPrefix ? `${rootPrefix}/${rel}` : rel);
  const fw = getFrameworkById(frameworkId);
  const domains = blueprint.extras.sampleDomains;
  const arch: ArchitectureId = blueprint.architecture;

  // package.json with resolved latest versions
  const deps: Record<string, string> = {};
  const devDeps: Record<string, string> = {};
  for (const dep of fw?.dependencies ?? []) {
    const v = `^${versionFor(versions, dep.name, dep.fallbackVersion)}`;
    if (dep.dev) devDeps[dep.name] = v;
    else deps[dep.name] = v;
  }

  const isNext = frameworkId === 'nextjs';
  const isVite = frameworkId === 'react-vite';
  const scripts: Record<string, string> = isNext
    ? { dev: 'next dev', build: 'next build', start: 'next start', test: 'vitest run', typecheck: 'tsc --noEmit' }
    : isVite
      ? { dev: 'vite', build: 'vite build', preview: 'vite preview', test: 'vitest run', typecheck: 'tsc --noEmit' }
      : {
          dev: 'tsx watch src/index.ts',
          build: 'tsc -p tsconfig.json',
          start: 'node dist/index.js',
          test: 'vitest run',
          typecheck: 'tsc --noEmit',
        };

  files.push({
    path: p('package.json'),
    category: 'config',
    description: `Package manifest for ${fw?.name ?? 'TypeScript'} with latest resolved dependencies`,
    content: JSON.stringify(
      {
        name: rootPrefix ? `@${blueprint.projectName}/${rootPrefix.split('/').pop()}` : blueprint.projectName,
        version: '0.1.0',
        private: true,
        type: 'module',
        scripts,
        dependencies: deps,
        devDependencies: devDeps,
      },
      null,
      2
    ) + '\n',
  });

  files.push({
    path: p('tsconfig.json'),
    category: 'config',
    description: 'Strict TypeScript configuration with clean path aliases',
    content: JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          strict: true,
          esModuleInterop: true,
          skipLibCheck: true,
          outDir: 'dist',
          baseUrl: '.',
          paths: { '@/*': ['src/*'] },
        },
        include: ['src/**/*'],
      },
      null,
      2
    ) + '\n',
  });

  // Shared design pattern code
  files.push(...generatePatternFiles(blueprint, 'typescript', p('src/shared')));

  // Architecture-specific layout
  if (arch === 'feature-sliced-design') {
    files.push(
      {
        path: p('src/app/providers/AppProviders.tsx'),
        category: 'architecture',
        description: 'FSD App Layer: root providers & composition',
        content: `import React from 'react';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
`,
      },
      {
        path: p('src/pages/home/ui/HomePage.tsx'),
        category: 'architecture',
        description: 'FSD Pages Layer: composes widgets & features',
        content: `import React from 'react';
import { DashboardHeader } from '@/widgets/dashboard-header';

export function HomePage() {
  return (
    <main>
      <DashboardHeader title="${blueprint.projectName}" />
      <section>Feature-Sliced Design workspace ready.</section>
    </main>
  );
}
`,
      },
      {
        path: p('src/widgets/dashboard-header/index.ts'),
        category: 'architecture',
        description: 'FSD Widget Public API',
        content: `export { DashboardHeader } from './ui/DashboardHeader';\n`,
      },
      {
        path: p('src/widgets/dashboard-header/ui/DashboardHeader.tsx'),
        category: 'architecture',
        description: 'FSD Widget UI block',
        content: `import React from 'react';

export function DashboardHeader({ title }: { title: string }) {
  return (
    <header>
      <h1>{title}</h1>
    </header>
  );
}
`,
      }
    );

    for (const domain of domains) {
      const Domain = pascal(domain);
      files.push(
        {
          path: p(`src/entities/${domain}/index.ts`),
          category: 'architecture',
          description: `FSD Entity Public API for ${Domain}`,
          content: `export type { ${Domain} } from './model/types';\n`,
        },
        {
          path: p(`src/entities/${domain}/model/types.ts`),
          category: 'architecture',
          description: `FSD Entity model for ${Domain}`,
          content: `export interface ${Domain} {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
}
`,
        },
        {
          path: p(`src/features/manage-${domain}/index.ts`),
          category: 'architecture',
          description: `FSD Feature Public API for managing ${Domain}`,
          content: `export { create${Domain}Action } from './api/create-${domain}';\n`,
        },
        {
          path: p(`src/features/manage-${domain}/api/create-${domain}.ts`),
          category: 'architecture',
          description: `FSD Feature mutation / Server Action for ${Domain}`,
          content: `import type { ${Domain} } from '@/entities/${domain}';

export async function create${Domain}Action(input: { name: string }): Promise<${Domain}> {
  return {
    id: crypto.randomUUID(),
    name: input.name,
    createdAt: new Date().toISOString(),
  };
}
`,
        }
      );
    }
  } else if (arch === 'modular-vertical-hybrid' || arch === 'modular-monolith') {
    for (const domain of domains) {
      const Domain = pascal(domain);
      files.push(
        {
          path: p(`src/modules/${domain}/public.ts`),
          category: 'architecture',
          description: `Public contract for "${domain}" bounded context — the ONLY allowed cross-module import`,
          content: `export type { ${Domain}Dto } from './domain/${domain}.entity.js';
export { create${Domain}Handler } from './features/create-${domain}/handler.js';
export { get${Domain}Handler } from './features/get-${domain}/handler.js';
`,
        },
        {
          path: p(`src/modules/${domain}/domain/${domain}.entity.ts`),
          category: 'architecture',
          description: `Domain entity for "${domain}" module`,
          content: `export interface ${Domain}Dto {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
}

export class ${Domain}Entity {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly createdAt: string = new Date().toISOString()
  ) {}

  toDto(): ${Domain}Dto {
    return { id: this.id, name: this.name, createdAt: this.createdAt };
  }
}
`,
        },
        {
          path: p(`src/modules/${domain}/features/create-${domain}/handler.ts`),
          category: 'architecture',
          description: `Vertical Slice: Create ${Domain} command handler + validation`,
          content: `import { z } from 'zod';
import { ${Domain}Entity, type ${Domain}Dto } from '../../domain/${domain}.entity.js';

export const create${Domain}Schema = z.object({
  name: z.string().min(2).max(120),
});

export type Create${Domain}Command = z.infer<typeof create${Domain}Schema>;

export async function create${Domain}Handler(input: Create${Domain}Command): Promise<${Domain}Dto> {
  const valid = create${Domain}Schema.parse(input);
  const entity = new ${Domain}Entity(crypto.randomUUID(), valid.name);
  return entity.toDto();
}
`,
        },
        {
          path: p(`src/modules/${domain}/features/get-${domain}/handler.ts`),
          category: 'architecture',
          description: `Vertical Slice: Get ${Domain} query handler`,
          content: `import type { ${Domain}Dto } from '../../domain/${domain}.entity.js';

export async function get${Domain}Handler(id: string): Promise<${Domain}Dto | null> {
  return {
    id,
    name: 'Sample ${Domain}',
    createdAt: new Date().toISOString(),
  };
}
`,
        }
      );
    }
  } else if (arch === 'vertical-slice') {
    for (const domain of domains) {
      const Domain = pascal(domain);
      files.push({
        path: p(`src/features/${domain}/create-${domain}.slice.ts`),
        category: 'architecture',
        description: `Self-contained Vertical Slice for creating ${Domain}`,
        content: `import { z } from 'zod';

export const Create${Domain}Request = z.object({
  name: z.string().min(2),
});

export async function handleCreate${Domain}(raw: unknown) {
  const input = Create${Domain}Request.parse(raw);
  return { id: crypto.randomUUID(), name: input.name, createdAt: new Date().toISOString() };
}
`,
      });
    }
  } else if (arch === 'clean-architecture' || arch === 'ddd') {
    for (const domain of domains) {
      const Domain = pascal(domain);
      files.push(
        {
          path: p(`src/domain/${domain}/${domain}.entity.ts`),
          category: 'architecture',
          description: `Inner Domain Ring: ${Domain} Entity / Aggregate Root (zero framework imports)`,
          content: `export interface ${Domain}Props {
  readonly id: string;
  readonly name: string;
  readonly createdAt: Date;
}

export class ${Domain} {
  private constructor(private readonly props: ${Domain}Props) {}

  static create(name: string): ${Domain} {
    if (name.trim().length < 2) {
      throw new Error('${Domain} name must be at least 2 characters');
    }
    return new ${Domain}({ id: crypto.randomUUID(), name: name.trim(), createdAt: new Date() });
  }

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }
}
`,
        },
        {
          path: p(`src/application/${domain}/create-${domain}.usecase.ts`),
          category: 'architecture',
          description: `Application Ring: Use Case orchestrating ${Domain} creation`,
          content: `import { ${Domain} } from '../../domain/${domain}/${domain}.entity.js';

export interface ${Domain}RepositoryPort {
  save(entity: ${Domain}): Promise<void>;
}

export class Create${Domain}UseCase {
  constructor(private readonly repository: ${Domain}RepositoryPort) {}

  async execute(input: { name: string }): Promise<{ id: string; name: string }> {
    const entity = ${Domain}.create(input.name);
    await this.repository.save(entity);
    return { id: entity.id, name: entity.name };
  }
}
`,
        },
        {
          path: p(`src/infrastructure/persistence/${domain}.repository.ts`),
          category: 'architecture',
          description: `Infrastructure Ring: Repository adapter for ${Domain}`,
          content: `import type { ${Domain} } from '../../domain/${domain}/${domain}.entity.js';
import type { ${Domain}RepositoryPort } from '../../application/${domain}/create-${domain}.usecase.js';

export class InMemory${Domain}Repository implements ${Domain}RepositoryPort {
  private readonly items = new Map<string, ${Domain}>();

  async save(entity: ${Domain}): Promise<void> {
    this.items.set(entity.id, entity);
  }
}
`,
        }
      );
    }
  } else if (arch === 'hexagonal') {
    for (const domain of domains) {
      const Domain = pascal(domain);
      files.push(
        {
          path: p(`src/core/ports/outbound/${domain}.port.ts`),
          category: 'architecture',
          description: `Outbound Port interface for ${Domain} persistence`,
          content: `export interface ${Domain}Record {
  id: string;
  name: string;
}

export interface ${Domain}StoragePort {
  save(record: ${Domain}Record): Promise<void>;
  findById(id: string): Promise<${Domain}Record | null>;
}
`,
        },
        {
          path: p(`src/core/services/${domain}.service.ts`),
          category: 'architecture',
          description: `Hexagonal Core Service using Outbound Ports`,
          content: `import type { ${Domain}Record, ${Domain}StoragePort } from '../ports/outbound/${domain}.port.js';

export class ${Domain}Service {
  constructor(private readonly storage: ${Domain}StoragePort) {}

  async create(name: string): Promise<${Domain}Record> {
    const record: ${Domain}Record = { id: crypto.randomUUID(), name };
    await this.storage.save(record);
    return record;
  }
}
`,
        },
        {
          path: p(`src/adapters/outbound/memory-${domain}.adapter.ts`),
          category: 'architecture',
          description: `Swappable Outbound Adapter for ${Domain}`,
          content: `import type { ${Domain}Record, ${Domain}StoragePort } from '../../core/ports/outbound/${domain}.port.js';

export class Memory${Domain}Adapter implements ${Domain}StoragePort {
  private readonly store = new Map<string, ${Domain}Record>();
  async save(record: ${Domain}Record): Promise<void> {
    this.store.set(record.id, record);
  }
  async findById(id: string): Promise<${Domain}Record | null> {
    return this.store.get(id) ?? null;
  }
}
`,
        }
      );
    }
  } else if (arch === 'microservices-eda') {
    files.push({
      path: p('contracts/events/envelope.ts'),
      category: 'architecture',
      description: 'Versioned Event Envelope shared across event-driven microservices',
      content: `export interface IntegrationEvent<TPayload = unknown> {
  readonly specVersion: '1.0';
  readonly id: string;
  readonly source: string;
  readonly type: string;
  readonly time: string;
  readonly correlationId: string;
  readonly data: TPayload;
}
`,
    });
    for (const domain of domains) {
      files.push({
        path: p(`services/${domain}-service/src/index.ts`),
        category: 'architecture',
        description: `Independent microservice entrypoint for "${domain}-service"`,
        content: `export const serviceMeta = {
  name: '${domain}-service',
  architecture: 'event-driven-microservice',
  healthEndpoint: '/health',
};

console.log(\`[\${serviceMeta.name}] ready\`);
`,
      });
    }
  } else {
    // Layered / N-Tier
    for (const domain of domains) {
      const Domain = pascal(domain);
      files.push(
        {
          path: p(`src/controllers/${domain}.controller.ts`),
          category: 'architecture',
          description: `Presentation Layer controller for ${Domain}`,
          content: `import { ${Domain}Service } from '../services/${domain}.service.js';

export class ${Domain}Controller {
  constructor(private readonly service = new ${Domain}Service()) {}

  async create(name: string) {
    return this.service.create(name);
  }
}
`,
        },
        {
          path: p(`src/services/${domain}.service.ts`),
          category: 'architecture',
          description: `Service Layer business logic for ${Domain}`,
          content: `export class ${Domain}Service {
  async create(name: string) {
    return { id: crypto.randomUUID(), name };
  }
}
`,
        }
      );
    }
  }

  // Entrypoint for backend TS frameworks
  if (!isNext && !isVite && arch !== 'microservices-eda') {
    const port = fw?.defaultPort ?? 3001;
    files.push({
      path: p('src/index.ts'),
      category: 'architecture',
      description: `Application bootstrap & health endpoints for ${fw?.name ?? 'TypeScript'}`,
      content:
        frameworkId === 'hono'
          ? `import { serve } from '@hono/node-server';
import { Hono } from 'hono';

const app = new Hono();

app.get('/health', (c) => c.json({ status: 'ok', service: '${blueprint.projectName}' }));
app.get('/ready', (c) => c.json({ status: 'ready', architecture: '${blueprint.architecture}' }));

const port = Number(process.env.PORT ?? ${port});
console.log(\`🚀 ${blueprint.projectName} listening on http://localhost:\${port}\`);
serve({ fetch: app.fetch, port });
`
          : `const port = Number(process.env.PORT ?? ${port});
console.log(\`🚀 ${blueprint.projectName} (${fw?.name ?? 'TypeScript'}) initialized on port \${port}\`);
export const bootstrap = { service: '${blueprint.projectName}', architecture: '${blueprint.architecture}', port };
`,
    });
  }

  if (blueprint.extras.includeSampleTests) {
    files.push({
      path: p('tests/workspace.smoke.test.ts'),
      category: 'test',
      description: 'Smoke unit test verifying workspace setup & core patterns',
      content: `import { describe, expect, it } from 'vitest';

describe('${blueprint.projectName} workspace smoke test', () => {
  it('runs test harness successfully', () => {
    expect('${blueprint.architecture}').toBeTruthy();
  });
});
`,
    });
  }

  return files;
}

function generatePythonApp(
  blueprint: WorkspaceBlueprint,
  frameworkId: FrameworkId,
  rootPrefix: string,
  versions: Record<string, ResolvedPackageVersion>
): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const p = (rel: string) => (rootPrefix ? `${rootPrefix}/${rel}` : rel);
  const fw = getFrameworkById(frameworkId);
  const pkgName = blueprint.projectName.replace(/-/g, '_');

  const deps = (fw?.dependencies ?? [])
    .filter((d) => !d.dev)
    .map((d) => `  "${d.name}>=${versionFor(versions, d.name, d.fallbackVersion)}",`)
    .join('\n');
  const devDeps = (fw?.dependencies ?? [])
    .filter((d) => d.dev)
    .map((d) => `  "${d.name}>=${versionFor(versions, d.name, d.fallbackVersion)}",`)
    .join('\n');

  files.push({
    path: p('pyproject.toml'),
    category: 'config',
    description: 'Modern Python pyproject.toml (uv/Poetry/Ruff/Pytest) with latest resolved versions',
    content: `[project]
name = "${blueprint.projectName}"
version = "0.1.0"
description = "${blueprint.description}"
requires-python = ">=3.12"
dependencies = [
${deps}
]

[project.optional-dependencies]
dev = [
${devDeps}
]

[tool.ruff]
line-length = 100
target-version = "py312"

[tool.pytest.ini_options]
testpaths = ["tests"]
`,
  });

  files.push(
    {
      path: p(`src/${pkgName}/__init__.py`),
      category: 'architecture',
      description: 'Python package root',
      content: `"""${blueprint.projectName} — ${blueprint.architecture}."""\n`,
    },
    {
      path: p(`src/${pkgName}/main.py`),
      category: 'architecture',
      description: 'FastAPI application bootstrap with health & readiness probes',
      content: `from fastapi import FastAPI

app = FastAPI(title="${blueprint.projectName}", version="0.1.0")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "${blueprint.projectName}"}


@app.get("/ready")
async def ready() -> dict[str, str]:
    return {"status": "ready", "architecture": "${blueprint.architecture}"}
`,
    },
    {
      path: p(`src/${pkgName}/core/config.py`),
      category: 'config',
      description: 'Pydantic v2 fail-fast environment settings',
      content: `from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "${blueprint.projectName}"
    environment: str = "development"
    port: int = 8000
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/${pkgName}"


settings = Settings()
`,
    }
  );

  for (const domain of blueprint.extras.sampleDomains) {
    const Domain = pascal(domain);
    files.push({
      path: p(`src/${pkgName}/modules/${domain}/service.py`),
      category: 'architecture',
      description: `Domain module "${domain}" service & Pydantic schema`,
      content: `from uuid import uuid4
from pydantic import BaseModel, Field


class Create${Domain}Input(BaseModel):
    name: str = Field(min_length=2, max_length=120)


class ${Domain}DTO(BaseModel):
    id: str
    name: str


async def create_${domain}(data: Create${Domain}Input) -> ${Domain}DTO:
    return ${Domain}DTO(id=str(uuid4()), name=data.name)
`,
    });
  }

  files.push(...generatePatternFiles(blueprint, 'python', p(`src/${pkgName}`)));

  if (blueprint.extras.includeSampleTests) {
    files.push({
      path: p('tests/test_health.py'),
      category: 'test',
      description: 'Pytest smoke test for health endpoint',
      content: `from ${pkgName}.main import app


def test_app_initialized() -> None:
    assert app.title == "${blueprint.projectName}"
`,
    });
  }

  return files;
}

function generateGoApp(
  blueprint: WorkspaceBlueprint,
  rootPrefix: string,
  versions: Record<string, ResolvedPackageVersion>
): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const p = (rel: string) => (rootPrefix ? `${rootPrefix}/${rel}` : rel);
  const chiVersion = versionFor(versions, 'github.com/go-chi/chi/v5', 'v5.2.1');

  files.push(
    {
      path: p('go.mod'),
      category: 'config',
      description: 'Go module manifest',
      content: `module github.com/org/${blueprint.projectName}

go 1.23

require (
	github.com/go-chi/chi/v5 ${chiVersion}
)
`,
    },
    {
      path: p('cmd/server/main.go'),
      category: 'architecture',
      description: 'Standard Go Layout entrypoint (`cmd/server/main.go`)',
      content: `package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
)

func main() {
	r := chi.NewRouter()
	r.Use(middleware.RequestID, middleware.Logger, middleware.Recoverer)

	r.Get("/health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]string{
			"status":       "ok",
			"service":      "${blueprint.projectName}",
			"architecture": "${blueprint.architecture}",
		})
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("${blueprint.projectName} listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, r))
}
`,
    }
  );

  for (const domain of blueprint.extras.sampleDomains) {
    const Domain = pascal(domain);
    files.push({
      path: p(`internal/domain/${domain}.go`),
      category: 'architecture',
      description: `Go internal domain port & entity for ${Domain}`,
      content: `package domain

import "context"

type ${Domain} struct {
	ID   string \`json:"id"\`
	Name string \`json:"name"\`
}

type ${Domain}Repository interface {
	FindByID(ctx context.Context, id string) (*${Domain}, error)
	Save(ctx context.Context, item *${Domain}) error
}
`,
    });
  }

  files.push(...generatePatternFiles(blueprint, 'go', p('internal')));

  if (blueprint.extras.includeSampleTests) {
    files.push({
      path: p('internal/domain/domain_test.go'),
      category: 'test',
      description: 'Go unit test verifying domain model initialization',
      content: `package domain

import "testing"

func TestWorkspaceReady(t *testing.T) {
	if "${blueprint.projectName}" == "" {
		t.Fatal("expected non-empty project name")
	}
}
`,
    });
  }

  return files;
}

function generateRustApp(
  blueprint: WorkspaceBlueprint,
  rootPrefix: string,
  versions: Record<string, ResolvedPackageVersion>
): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const p = (rel: string) => (rootPrefix ? `${rootPrefix}/${rel}` : rel);
  const axumV = versionFor(versions, 'axum', '0.8.1');
  const tokioV = versionFor(versions, 'tokio', '1.43.0');
  const serdeV = versionFor(versions, 'serde', '1.0.217');
  const tracingV = versionFor(versions, 'tracing', '0.1.41');
  const thiserrorV = versionFor(versions, 'thiserror', '2.0.11');

  files.push(
    {
      path: p('Cargo.toml'),
      category: 'config',
      description: 'Rust Cargo manifest with latest resolved crate versions',
      content: `[package]
name = "${blueprint.projectName}"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "${axumV}"
tokio = { version = "${tokioV}", features = ["full"] }
serde = { version = "${serdeV}", features = ["derive"] }
tracing = "${tracingV}"
thiserror = "${thiserrorV}"
`,
    },
    {
      path: p('src/main.rs'),
      category: 'architecture',
      description: 'Rust Axum async server bootstrap',
      content: `use axum::{routing::get, Json, Router};
use serde::Serialize;

#[derive(Serialize)]
struct HealthResponse {
    status: &'static str,
    service: &'static str,
    architecture: &'static str,
}

async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok",
        service: "${blueprint.projectName}",
        architecture: "${blueprint.architecture}",
    })
}

#[tokio::main]
async fn main() {
    let app = Router::new().route("/health", get(health));
    let listener = tokio::net::TcpListener::bind("0.0.0.0:8080").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
`,
    },
    {
      path: p('src/domain/error.rs'),
      category: 'pattern',
      description: 'Typed Rust domain errors using thiserror',
      content: `use thiserror::Error;

#[derive(Debug, Error)]
pub enum DomainError {
    #[error("entity not found: {0}")]
    NotFound(String),
    #[error("validation failed: {0}")]
    Validation(String),
}
`,
    }
  );

  if (blueprint.extras.includeSampleTests) {
    files.push({
      path: p('tests/smoke_test.rs'),
      category: 'test',
      description: 'Rust integration smoke test',
      content: `#[test]
fn workspace_smoke_test() {
    assert!(!env!("CARGO_PKG_NAME").is_empty());
}
`,
    });
  }

  return files;
}

function generateFlutterApp(
  blueprint: WorkspaceBlueprint,
  rootPrefix: string,
  versions: Record<string, ResolvedPackageVersion>
): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const p = (rel: string) => (rootPrefix ? `${rootPrefix}/${rel}` : rel);
  const pkgName = blueprint.projectName.replace(/-/g, '_');

  files.push(
    {
      path: p('pubspec.yaml'),
      category: 'config',
      description: 'Flutter pubspec.yaml with latest resolved pub.dev packages',
      content: `name: ${pkgName}
description: "${blueprint.description}"
publish_to: 'none'
version: 0.1.0+1

environment:
  sdk: ">=3.6.0 <4.0.0"

dependencies:
  flutter:
    sdk: flutter
  go_router: ^${versionFor(versions, 'go_router', '14.8.0')}
  flutter_riverpod: ^${versionFor(versions, 'flutter_riverpod', '2.6.1')}
  dio: ^${versionFor(versions, 'dio', '5.8.0')}
  fpdart: ^${versionFor(versions, 'fpdart', '1.1.1')}

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^5.0.0
`,
    },
    {
      path: p('lib/main.dart'),
      category: 'architecture',
      description: 'Flutter ProviderScope entrypoint',
      content: `import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/router/app_router.dart';

void main() {
  runApp(const ProviderScope(child: App()));
}

class App extends ConsumerWidget {
  const App({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(appRouterProvider);
    return MaterialApp.router(
      title: '${blueprint.projectName}',
      routerConfig: router,
      theme: ThemeData(useMaterial3: true, colorSchemeSeed: Colors.indigo),
    );
  }
}
`,
    },
    {
      path: p('lib/core/router/app_router.dart'),
      category: 'architecture',
      description: 'Declarative GoRouter configuration',
      content: `import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(
        path: '/',
        builder: (context, state) => const Scaffold(
          body: Center(child: Text('${blueprint.projectName} — Clean Architecture')),
        ),
      ),
    ],
  );
});
`,
    }
  );

  for (const domain of blueprint.extras.sampleDomains) {
    const Domain = pascal(domain);
    files.push(
      {
        path: p(`lib/features/${domain}/domain/entities/${domain}_entity.dart`),
        category: 'architecture',
        description: `Flutter Feature-First Clean Architecture entity for ${Domain}`,
        content: `class ${Domain}Entity {
  const ${Domain}Entity({required this.id, required this.name});
  final String id;
  final String name;
}
`,
      },
      {
        path: p(`lib/features/${domain}/domain/repositories/${domain}_repository.dart`),
        category: 'architecture',
        description: `Repository contract for ${Domain} feature`,
        content: `import '../entities/${domain}_entity.dart';

abstract interface class ${Domain}Repository {
  Future<List<${Domain}Entity>> fetchAll();
}
`,
      },
      {
        path: p(`lib/features/${domain}/presentation/providers/${domain}_provider.dart`),
        category: 'architecture',
        description: `Riverpod unidirectional state provider for ${Domain}`,
        content: `import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/entities/${domain}_entity.dart';

final ${domain}ListProvider = FutureProvider<List<${Domain}Entity>>((ref) async {
  return const [${Domain}Entity(id: '1', name: 'Sample ${Domain}')];
});
`,
      }
    );
  }

  files.push(...generatePatternFiles(blueprint, 'dart', p('lib/core')));

  if (blueprint.extras.includeSampleTests) {
    files.push({
      path: p('test/app_smoke_test.dart'),
      category: 'test',
      description: 'Flutter widget & domain smoke test',
      content: `import 'package:flutter_test/flutter_test.dart';

void main() {
  test('workspace smoke test', () {
    expect('${blueprint.projectName}'.isNotEmpty, isTrue);
  });
}
`,
    });
  }

  return files;
}

function generateDotNetApp(blueprint: WorkspaceBlueprint, rootPrefix: string): GeneratedFile[] {
  const p = (rel: string) => (rootPrefix ? `${rootPrefix}/${rel}` : rel);
  const csName = pascal(blueprint.projectName);
  return [
    {
      path: p(`src/${csName}.Api/${csName}.Api.csproj`),
      category: 'config',
      description: '.NET 9 Web API project file',
      content: `<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net9.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>
</Project>
`,
    },
    {
      path: p(`src/${csName}.Api/Program.cs`),
      category: 'architecture',
      description: 'ASP.NET Core Minimal API entrypoint',
      content: `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.MapGet("/health", () => Results.Ok(new { status = "ok", service = "${blueprint.projectName}", architecture = "${blueprint.architecture}" }));

app.Run();
`,
    },
  ];
}

function generateJavaApp(blueprint: WorkspaceBlueprint, rootPrefix: string): GeneratedFile[] {
  const p = (rel: string) => (rootPrefix ? `${rootPrefix}/${rel}` : rel);
  const className = `${pascal(blueprint.projectName)}Application`;
  return [
    {
      path: p('build.gradle'),
      category: 'config',
      description: 'Spring Boot 3 Gradle build configuration',
      content: `plugins {
    id 'java'
    id 'org.springframework.boot' version '3.4.2'
    id 'io.spring.dependency-management' version '1.1.7'
}

java {
    toolchain { languageVersion = JavaLanguageVersion.of(21) }
}

repositories { mavenCentral() }

dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-web'
    implementation 'org.springframework.modulith:spring-modulith-starter-core:1.3.2'
    testImplementation 'org.springframework.boot:spring-boot-starter-test'
}
`,
    },
    {
      path: p(`src/main/java/com/app/${className}.java`),
      category: 'architecture',
      description: 'Spring Boot 3 Modulith entrypoint',
      content: `package com.app;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ${className} {
    public static void main(String[] args) {
        SpringApplication.run(${className}.class, args);
    }
}
`,
    },
  ];
}

export function generateArchitectureFiles(
  blueprint: WorkspaceBlueprint,
  versions: Record<string, ResolvedPackageVersion>
): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const isPolyglot = blueprint.projectType === 'polyglot-monorepo' || blueprint.languages.length > 1;

  if (isPolyglot) {
    // Root Turborepo + pnpm polyglot orchestration
    files.push(
      {
        path: 'package.json',
        category: 'config',
        description: 'Polyglot Monorepo root package.json orchestrated with Turborepo',
        content: JSON.stringify(
          {
            name: blueprint.projectName,
            private: true,
            packageManager: 'pnpm@9.15.9',
            scripts: {
              dev: 'turbo run dev',
              build: 'turbo run build',
              test: 'turbo run test',
              typecheck: 'turbo run typecheck',
            },
            devDependencies: {
              turbo: `^${versionFor(versions, 'turbo', '2.4.2')}`,
            },
          },
          null,
          2
        ) + '\n',
      },
      {
        path: 'pnpm-workspace.yaml',
        category: 'config',
        description: 'pnpm workspace definition for JS/TS apps and shared packages',
        content: `packages:\n  - "apps/*"\n  - "packages/*"\n`,
      },
      {
        path: 'turbo.json',
        category: 'config',
        description: 'Turborepo task pipeline & caching graph',
        content: JSON.stringify(
          {
            $schema: 'https://turbo.build/schema.json',
            tasks: {
              build: { dependsOn: ['^build'], outputs: ['dist/**', '.next/**'] },
              test: { dependsOn: ['^build'] },
              typecheck: { dependsOn: ['^build'] },
              dev: { cache: false, persistent: true },
            },
          },
          null,
          2
        ) + '\n',
      },
      {
        path: 'packages/shared-contracts/package.json',
        category: 'architecture',
        description: 'Shared API contracts & OpenAPI types package across services',
        content: JSON.stringify(
          {
            name: `@${blueprint.projectName}/shared-contracts`,
            version: '0.1.0',
            private: true,
            type: 'module',
            main: './src/index.ts',
          },
          null,
          2
        ) + '\n',
      },
      {
        path: 'packages/shared-contracts/src/index.ts',
        category: 'architecture',
        description: 'Contract-first shared domain types across polyglot apps',
        content: `export interface ApiResponse<T> {
  data: T;
  meta: { requestId: string; timestamp: string };
}
`,
      }
    );

    // Generate each framework as its own app under apps/
    for (const fwId of blueprint.frameworks) {
      const fw = getFrameworkById(fwId);
      if (!fw) continue;
      const appDir = `apps/${fw.id}`;
      if (fw.language === 'typescript') {
        files.push(...generateTypeScriptApp(blueprint, fw.id, appDir, versions));
      } else if (fw.language === 'python') {
        files.push(...generatePythonApp(blueprint, fw.id, appDir, versions));
      } else if (fw.language === 'go') {
        files.push(...generateGoApp(blueprint, appDir, versions));
      } else if (fw.language === 'rust') {
        files.push(...generateRustApp(blueprint, appDir, versions));
      } else if (fw.language === 'dart') {
        files.push(...generateFlutterApp(blueprint, appDir, versions));
      } else if (fw.language === 'csharp') {
        files.push(...generateDotNetApp(blueprint, appDir));
      } else if (fw.language === 'java') {
        files.push(...generateJavaApp(blueprint, appDir));
      }
    }
    return files;
  }

  // Single-language workspace
  const primaryLang = blueprint.languages[0] ?? 'typescript';
  const primaryFw = blueprint.frameworks[0] ?? 'hono';

  if (primaryLang === 'typescript') {
    files.push(...generateTypeScriptApp(blueprint, primaryFw, '', versions));
  } else if (primaryLang === 'python') {
    files.push(...generatePythonApp(blueprint, primaryFw, '', versions));
  } else if (primaryLang === 'go') {
    files.push(...generateGoApp(blueprint, '', versions));
  } else if (primaryLang === 'rust') {
    files.push(...generateRustApp(blueprint, '', versions));
  } else if (primaryLang === 'dart') {
    files.push(...generateFlutterApp(blueprint, '', versions));
  } else if (primaryLang === 'csharp') {
    files.push(...generateDotNetApp(blueprint, ''));
  } else if (primaryLang === 'java') {
    files.push(...generateJavaApp(blueprint, ''));
  }

  return files;
}
