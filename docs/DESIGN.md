# WorkspaceBuilder — System Architecture & Design Specification

## 1. Vision & Goals

**WorkspaceBuilder** is an end-to-end software workspace scaffolding platform that eliminates repetitive project setup and architectural inconsistency. It guides developers through an opinionated, research-backed workflow to pick languages, frameworks, infrastructure, latest libraries, architecture styles, and modern design patterns — then produces a **complete, idiomatic, ready-to-run software workspace**.

In parallel, it ships a **standalone, provider-agnostic AI Plugin** (`@workspace-builder/ai-plugin`) that works with **any AI model provider** (OpenAI, Anthropic Claude, Google Gemini, Ollama local models, or any OpenAI-compatible API) as well as via the **Model Context Protocol (MCP)** so AI assistants and custom apps can architect and generate workspaces autonomously.

### Core Goals
- **Single Source of Truth**: One shared `@workspace-builder/core` engine powers the CLI, the Web UI, and the AI Plugin — guaranteeing identical output quality and zero logic duplication.
- **Real Code, Not Empty Directories**: Every selected architecture and design pattern produces clean, idiomatic starter code in the target language, plus ADRs, Mermaid architecture diagrams, Docker/CI configs, and AI assistant rule files (`AGENTS.md`).
- **Always Up-to-Date Dependencies**: Live registry version resolver fetches the latest stable package versions from npm, PyPI, crates.io, and pub.dev (with curated fallbacks when offline).
- **Provider-Agnostic AI Plugin**: Zero vendor lock-in. Supports OpenAI, Anthropic, Gemini, Ollama, and custom OpenAI-compatible providers via lightweight native `fetch` adapters, plus an MCP server and universal tool schemas.

---

## 2. Monorepo Structure

```text
WorkspaceBuilder/
├── docs/
│   ├── RESEARCH-PATTERNS-2026.md     # Comprehensive architecture & pattern research
│   └── DESIGN.md                     # This specification
├── packages/
│   ├── core/                         # @workspace-builder/core
│   │   ├── src/
│   │   │   ├── types/                # Blueprint, Catalog, Plan, GeneratedFile, Audit types
│   │   │   ├── catalog/              # Languages, Frameworks, Architectures, Patterns, Infra, Presets
│   │   │   ├── advisor/              # Compatibility validator & smart recommendation engine
│   │   │   ├── versions/             # Live package version resolver (npm, PyPI, crates.io, pub.dev)
│   │   │   ├── generators/           # Architecture layouts, Pattern codegens, Infra/CI, Docs/ADRs/AGENTS.md
│   │   │   ├── auditor/              # Existing workspace health & architecture auditor
│   │   │   └── engine.ts             # Orchestrator: plan -> resolve versions -> render virtual FS -> write to disk
│   │   └── tests/                    # Comprehensive Vitest unit & integration tests
│   ├── cli/                          # @workspace-builder/cli
│   │   └── src/                      # Interactive terminal wizard, presets, blueprint import/export, dry-run, audit
│   ├── web/                          # @workspace-builder/web
│   │   └── src/                      # React + Vite + Tailwind interactive visual wizard, live file tree & code preview, ZIP export, CLI command generator
│   └── ai-plugin/                    # @workspace-builder/ai-plugin
│       └── src/
│           ├── providers/            # Provider-agnostic adapters: OpenAI, Anthropic, Gemini, Ollama, OpenAI-Compatible
│           ├── tools/                # Universal tool definitions + OpenAI/Anthropic/Gemini schema translators + executor
│           ├── agent/                # WorkspaceAIPlugin (recommend, design, generate custom domain workspaces)
│           ├── mcp/                  # Standalone MCP Server (JSON-RPC 2.0 over stdio)
│           └── cli.ts                # Standalone `workspace-ai` CLI
├── package.json
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

---

## 3. Core Engine Design (`@workspace-builder/core`)

### 3.1 `WorkspaceBlueprint` Schema
Every generation — whether from CLI, Web UI, JSON file, or AI Plugin — compiles to a single validated `WorkspaceBlueprint`:
- `projectName`, `description`, `scale` (`mvp` | `startup` | `enterprise`), `projectType` (`backend` | `frontend` | `fullstack` | `mobile` | `polyglot-monorepo` | `cli` | `library`)
- `languages`: one or more languages (`typescript`, `python`, `go`, `rust`, `dart`, `csharp`, `java`)
- `frameworks`: selected frameworks matching chosen languages (`nextjs`, `react-vite`, `nestjs`, `hono`, `fastify`, `fastapi`, `django`, `go-chi`, `rust-axum`, `flutter`, `dotnet-minimal`, `spring-boot`)
- `architecture`: chosen macro/micro architecture (`modular-monolith`, `vertical-slice`, `modular-vertical-hybrid`, `clean-architecture`, `hexagonal`, `feature-sliced-design`, `microservices-eda`, `ddd`, `layered`)
- `designPatterns`: array of selected design pattern IDs (from 22 modern patterns across Backend, Distributed, Frontend, Mobile, and AI categories)
- `infrastructure`: databases (`postgresql`, `mysql`, `mongodb`, `sqlite`, `redis`), messaging (`kafka`, `rabbitmq`, `bullmq`, `nats`), containerization (`docker`, `kubernetes`, `terraform`), cicd (`github-actions`, `gitlab-ci`), observability (`opentelemetry`, `structured-logging`, `healthchecks`), auth (`jwt`, `oauth2`, `session`, `none`), testing (`unit`, `integration`, `e2e`)
- `extras`: `generateAdrs`, `generateArchitectureDocs`, `generateAiContext` (`AGENTS.md`, `.cursor/rules`), `generateSampleDomain` (custom domain modules e.g., `["users", "orders"]`), `resolveLatestVersions`

### 3.2 Virtual File System Output
`generateWorkspace(blueprint)` returns a deterministic, in-memory `GeneratedWorkspace` containing:
- `files: GeneratedFile[]` (path, content, category, language, description)
- `tree: FileTreeNode` (nested tree for instant CLI/Web/AI preview)
- `advice: AdviceItem[]` (warnings, tips, auto-suggestions)
- `resolvedVersions: Record<string, string>` (exact versions fetched or fallback)
- `blueprint: WorkspaceBlueprint` (also emitted as `workspace.blueprint.json` inside the generated project)

Because generation runs purely in memory first, **both browser (Web UI + ZIP export) and Node.js (CLI + MCP + disk writer)** execute the exact same generator code!

---

## 4. Provider-Agnostic AI Plugin Design (`@workspace-builder/ai-plugin`)

### 4.1 Universal Provider Interface
```ts
export interface AIProviderAdapter {
  readonly name: string;
  chat(request: AIChatRequest): Promise<AIChatResponse>;
}
```
Built-in zero-dependency (`fetch`) adapters:
1. `OpenAIAdapter` (OpenAI API & any OpenAI-compatible base URL: OpenRouter, Groq, DeepSeek, Together, LM Studio, vLLM, Azure)
2. `AnthropicAdapter` (Anthropic Messages API with native tool-use)
3. `GeminiAdapter` (Google Gemini `generateContent` REST API with native function calling)
4. `OllamaAdapter` (Local Ollama `/api/chat` with tool calling & JSON mode)

### 4.2 Modes of Operation
1. **Autonomous Architect Agent (`WorkspaceAIPlugin`)**: Takes a plain-language prompt (e.g., in Arabic or English), runs a structured reasoning + tool-calling loop against `@workspace-builder/core`, selects optimal stack/architecture/patterns/domain modules, validates compatibility, and generates the full workspace (either returning virtual files or writing to disk).
2. **MCP Server (`workspace-ai-mcp`)**: Exposes 6 standardized MCP tools over `stdio` JSON-RPC 2.0:
   - `list_workspace_catalog`
   - `list_presets`
   - `validate_and_advise`
   - `preview_workspace`
   - `generate_workspace`
   - `audit_workspace`
3. **Universal Tool Kit (`getToolDefinitions(format)`)**: Export tool schemas directly formatted for `'openai' | 'anthropic' | 'gemini' | 'mcp'` + `executeWorkspaceTool(name, args)` so developers can plug WorkspaceBuilder into any existing agent runtime.

---

## 5. Verification Strategy
- Unit & integration tests (Vitest) covering:
  - Catalog integrity & preset validity
  - Compatibility advisor rules
  - Generators across all 7 languages, 9 architectures, and 22 design patterns
  - Version resolver (mocked + fallback behavior)
  - Workspace auditor
  - AI Plugin adapters (mocked fetch for OpenAI, Anthropic, Gemini, Ollama), tool schema translators, tool executor, agent loop, and MCP JSON-RPC protocol handler
- End-to-end CLI smoke test generating a real workspace to a temp folder and auditing it.
- Web UI production build verification (`vite build`) + TypeScript strict typecheck across all 4 packages.
