import { getArchitectureById } from '../catalog/architectures.js';
import { getFrameworkById, getLanguageById } from '../catalog/languages.js';
import { getPatternById } from '../catalog/patterns.js';
import type { GeneratedFile, WorkspaceBlueprint } from '../types/index.js';

function buildMermaidDiagram(blueprint: WorkspaceBlueprint): string {
  const domains = blueprint.extras.sampleDomains;
  if (blueprint.architecture === 'feature-sliced-design') {
    return `\`\`\`mermaid
flowchart TD
  App["app (Providers & Routing)"] --> Pages["pages (Routes)"]
  Pages --> Widgets["widgets (Composite UI)"]
  Widgets --> Features["features (${domains.map((d) => `manage-${d}`).join(', ')})"]
  Features --> Entities["entities (${domains.join(', ')})"]
  Entities --> Shared["shared (Atomic UI, API, Patterns)"]
\`\`\``;
  }

  if (blueprint.architecture === 'clean-architecture' || blueprint.architecture === 'ddd') {
    return `\`\`\`mermaid
flowchart LR
  Pres["Presentation / API"] --> App["Application (Use Cases)"]
  Infra["Infrastructure (DB / External Adapters)"] --> App
  App --> Domain["Core Domain (${domains.join(', ')})"]
\`\`\``;
  }

  if (blueprint.architecture === 'hexagonal') {
    return `\`\`\`mermaid
flowchart LR
  InAdapter["Inbound Adapters (HTTP / CLI / Events)"] --> InPort["Inbound Ports"]
  InPort --> Core["Hexagonal Core (${domains.join(', ')})"]
  Core --> OutPort["Outbound Ports"]
  OutPort --> OutAdapter["Outbound Adapters (${blueprint.infrastructure.databases.join(', ') || 'Memory'})"]
\`\`\``;
  }

  if (blueprint.architecture === 'microservices-eda') {
    const svcNodes = domains.map((d) => `  GW --> ${d}["${d}-service"]\n  ${d} --> Broker`).join('\n');
    return `\`\`\`mermaid
flowchart TD
  Client["Clients (Web / Mobile)"] --> GW["API Gateway / BFF"]
${svcNodes}
  Broker["Event Broker (${blueprint.infrastructure.messaging.join(', ') || 'Events'})"]
\`\`\``;
  }

  const modNodes = domains.map((d) => `  API --> M_${d}["Module: ${d} (Vertical Slices)"]`).join('\n');
  return `\`\`\`mermaid
flowchart TD
  API["Entrypoint (${blueprint.frameworks.join(', ')})"]
${modNodes}
  Shared["Shared Kernel (Patterns & Observability)"]
  DB[("Data Layer (${blueprint.infrastructure.databases.join(', ') || 'Storage'})")]
  API --> Shared
  Shared --> DB
\`\`\``;
}

export function generateDocumentationFiles(blueprint: WorkspaceBlueprint): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const arch = getArchitectureById(blueprint.architecture);
  const patternNames = blueprint.designPatterns
    .map((id) => getPatternById(id)?.name ?? id)
    .map((n) => `- ${n}`)
    .join('\n');

  const langNames = blueprint.languages.map((id) => getLanguageById(id)?.name ?? id).join(', ');
  const fwNames = blueprint.frameworks.map((id) => getFrameworkById(id)?.name ?? id).join(', ');

  // 1. Portable Blueprint file (allows regenerating or sharing standard across teams!)
  files.push({
    path: 'workspace.blueprint.json',
    category: 'config',
    description: 'Portable team blueprint — commit and reuse across new projects',
    content: JSON.stringify(blueprint, null, 2) + '\n',
  });

  // 2. README.md
  files.push({
    path: 'README.md',
    category: 'documentation',
    description: 'Project quickstart, stack overview, and structure guide',
    content: `# ${blueprint.projectName}

> ${blueprint.description}

## Tech Stack & Blueprint Summary

| Dimension | Selection |
|---|---|
| **Project Type & Scale** | \`${blueprint.projectType}\` (\`${blueprint.scale}\`) |
| **Languages** | ${langNames} |
| **Frameworks** | ${fwNames} |
| **Architecture** | **${arch?.name ?? blueprint.architecture}** |
| **Databases / Cache** | ${blueprint.infrastructure.databases.join(', ') || 'None'} |
| **Messaging** | ${blueprint.infrastructure.messaging.join(', ') || 'None'} |
| **Auth** | \`${blueprint.infrastructure.auth}\` |
| **Domain Modules** | ${blueprint.extras.sampleDomains.map((d) => `\`${d}\``).join(', ')} |

## Included Design Patterns

${patternNames}

## Quick Start

1. Copy \`.env.example\` to \`.env\` and fill in secrets.
2. ${blueprint.infrastructure.containers.includes('docker') ? 'Start local infrastructure: `docker compose up -d`' : 'Install project dependencies.'}
3. Read [ARCHITECTURE.md](./ARCHITECTURE.md) and [docs/adr/](./docs/adr/) for architecture boundaries and rules.

---
*Scaffolded with [WorkspaceBuilder](https://github.com/workspace-builder) — reproducible, architecture-first workspaces.*
`,
  });

  // 3. ARCHITECTURE.md with dynamic Mermaid diagram
  if (blueprint.extras.generateArchitectureDocs) {
    const rules = (arch?.dependencyRules ?? []).map((r) => `- ${r}`).join('\n');
    files.push({
      path: 'ARCHITECTURE.md',
      category: 'documentation',
      description: 'Living architecture guide with Mermaid diagram and strict dependency rules',
      content: `# Architecture Guide — ${blueprint.projectName}

## Selected Architecture: ${arch?.name ?? blueprint.architecture}

${arch?.summary ?? ''}

## System Diagram

${buildMermaidDiagram(blueprint)}

## Dependency & Boundary Rules (Enforced)

${rules}

## Enabled Design Patterns

${blueprint.designPatterns
  .map((id) => {
    const p = getPatternById(id);
    return p ? `### ${p.name}\n- **Solves:** ${p.solves}\n- **Overview:** ${p.summary}` : `- ${id}`;
  })
  .join('\n\n')}
`,
    });
  }

  // 4. Architecture Decision Records (ADRs)
  if (blueprint.extras.generateAdrs) {
    const today = new Date().toISOString().slice(0, 10);
    files.push(
      {
        path: 'docs/adr/0001-architecture-style.md',
        category: 'documentation',
        description: 'ADR 0001 documenting the chosen architecture style and trade-offs',
        content: `# ADR 0001: Adopt ${arch?.name ?? blueprint.architecture}

- **Date:** ${today}
- **Status:** Accepted
- **Scale Target:** ${blueprint.scale}

## Context
We need a predictable, maintainable folder structure for **${blueprint.projectName}** (\`${blueprint.projectType}\`) so every contributor places domain logic, adapters, and tests in the exact same way.

## Decision
We adopt **${arch?.name ?? blueprint.architecture}**.

## Benefits
${(arch?.pros ?? []).map((p) => `- ${p}`).join('\n')}

## Trade-offs & Mitigations
${(arch?.tradeoffs ?? []).map((t) => `- ${t}`).join('\n')}
`,
      },
      {
        path: 'docs/adr/0002-design-patterns.md',
        category: 'documentation',
        description: 'ADR 0002 documenting the standard design patterns enforced in this workspace',
        content: `# ADR 0002: Standardize Core Design Patterns

- **Date:** ${today}
- **Status:** Accepted

## Decision
All modules in **${blueprint.projectName}** use the following shared design patterns to avoid ad-hoc solutions:

${patternNames}

## Consequences
- New features reuse pattern primitives from \`shared/patterns/\` (or language equivalent) rather than reinventing error handling, retries, or transactions.
`,
      }
    );
  }

  // 5. AI Coding Assistant Context Files (AGENTS.md + .cursor/rules/architecture.mdc)
  if (blueprint.extras.generateAiContext) {
    const rules = (arch?.dependencyRules ?? []).map((r) => `- ${r}`).join('\n');
    const aiGuide = `# AI Agent & Coding Assistant Rules — ${blueprint.projectName}

You are working inside **${blueprint.projectName}**, scaffolded with **${arch?.name ?? blueprint.architecture}**.

## Non-Negotiable Architecture Rules
${rules}

## Required Patterns
When adding new features, ALWAYS follow these established patterns already present in the codebase:
${patternNames}

## Checklist Before Completing Any Change
1. Place new domain features inside the right module/slice — never dump business logic in controllers or shared utils.
2. Validate external input with typed schemas at the boundary.
3. Return typed \`Result\` / explicit errors for expected business failures instead of throwing untyped exceptions.
4. Keep unit tests colocated or under \`tests/\` and ensure \`typecheck\` + \`test\` pass.
`;

    files.push(
      {
        path: 'AGENTS.md',
        category: 'ai-context',
        description: 'Universal AI coding agent instructions enforcing architecture & patterns',
        content: aiGuide,
      },
      {
        path: '.cursor/rules/architecture.mdc',
        category: 'ai-context',
        description: 'Cursor / IDE AI rule file keeping generated code aligned with architecture',
        content: `---\ndescription: Enforce ${arch?.name ?? blueprint.architecture} and design patterns for ${blueprint.projectName}\nglobs: "**/*"\nalwaysApply: true\n---\n\n${aiGuide}`,
      }
    );
  }

  return files;
}
