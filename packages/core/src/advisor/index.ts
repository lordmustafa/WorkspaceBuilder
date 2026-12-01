import { getArchitectureById } from '../catalog/architectures.js';
import { getFrameworkById } from '../catalog/languages.js';
import { getPatternById } from '../catalog/patterns.js';
import type {
  AdviceItem,
  ArchitectureId,
  DesignPatternId,
  ProjectScale,
  ProjectType,
  WorkspaceBlueprint,
} from '../types/index.js';

/**
 * Validates architectural choices and returns actionable warnings, errors, and smart tips.
 */
export function adviseBlueprint(blueprint: WorkspaceBlueprint): AdviceItem[] {
  const advice: AdviceItem[] = [];
  const arch = getArchitectureById(blueprint.architecture);

  // 1. Scale vs Architecture over-engineering checks
  if (blueprint.scale === 'mvp' && blueprint.architecture === 'microservices-eda') {
    advice.push({
      code: 'OVERENGINEERING_MICROSERVICES_MVP',
      severity: 'warning',
      title: 'Microservices is heavy for an MVP',
      message:
        'Event-Driven Microservices adds network latency, distributed transactions, and DevOps overhead that usually slows down MVPs.',
      suggestion:
        'Start with "Modular Monolith + Vertical Slices" and extract modules into services only after finding real scaling bottlenecks.',
    });
  }

  if (blueprint.scale === 'mvp' && blueprint.architecture === 'ddd') {
    advice.push({
      code: 'OVERENGINEERING_DDD_MVP',
      severity: 'warning',
      title: 'Full tactical DDD may slow down an MVP',
      message:
        'Aggregates, Specifications, and Anti-Corruption Layers shine on complex enterprise domains but add ceremony to early prototypes.',
      suggestion: 'Consider Vertical Slice Architecture or Layered for MVP speed, then evolve into DDD where domain complexity emerges.',
    });
  }

  // 2. Frontend vs Backend architecture mismatches
  if (
    blueprint.architecture === 'feature-sliced-design' &&
    (blueprint.projectType === 'backend' || blueprint.projectType === 'cli')
  ) {
    advice.push({
      code: 'FSD_ON_BACKEND',
      severity: 'warning',
      title: 'Feature-Sliced Design is tailored for Frontend UIs',
      message:
        'FSD layers (`pages`, `widgets`, `features`, `entities`, `shared`) are designed for client/UI apps rather than pure backend APIs.',
      suggestion: 'Switch to "Modular Monolith + Vertical Slices" or "Hexagonal Architecture" for backend services.',
    });
  }

  // 3. Framework vs Language alignment
  for (const fwId of blueprint.frameworks) {
    const fw = getFrameworkById(fwId);
    if (fw && !blueprint.languages.includes(fw.language)) {
      advice.push({
        code: 'FRAMEWORK_LANGUAGE_MISMATCH',
        severity: 'error',
        title: `Framework "${fw.name}" requires "${fw.language}"`,
        message: `You selected ${fw.name}, which uses ${fw.language}, but ${fw.language} is not in your selected languages.`,
        suggestion: `Add "${fw.language}" to languages or remove "${fwId}".`,
      });
    }
  }

  // 4. Pattern dependency checks
  const hasMessaging = blueprint.infrastructure.messaging.length > 0;
  for (const patternId of blueprint.designPatterns) {
    const pattern = getPatternById(patternId);
    if (!pattern) continue;

    if (pattern.requiresMessaging && !hasMessaging) {
      advice.push({
        code: `PATTERN_NEEDS_MESSAGING_${patternId.toUpperCase()}`,
        severity: 'warning',
        title: `${pattern.name} works best with a message broker`,
        message: `You enabled "${pattern.name}" without selecting Kafka, RabbitMQ, BullMQ, or NATS.`,
        suggestion: 'Add a message broker (e.g. Kafka, RabbitMQ, or BullMQ) in Infrastructure, or use in-process Domain Events.',
      });
    }
  }

  if (
    blueprint.designPatterns.includes('idempotency-key') &&
    !blueprint.infrastructure.databases.includes('redis') &&
    !blueprint.infrastructure.databases.includes('postgresql')
  ) {
    advice.push({
      code: 'IDEMPOTENCY_STORAGE',
      severity: 'tip',
      title: 'Idempotency Keys need durable/atomic backing storage',
      message: 'Adding Redis or PostgreSQL lets your Idempotency Key middleware enforce atomic deduplication across instances.',
      suggestion: 'Enable Redis in Infrastructure for fast atomic `SET NX EX` locks.',
    });
  }

  if (
    blueprint.architecture === 'microservices-eda' &&
    !blueprint.designPatterns.includes('transactional-outbox')
  ) {
    advice.push({
      code: 'MICROSERVICES_OUTBOX_TIP',
      severity: 'tip',
      title: 'Consider enabling the Transactional Outbox pattern',
      message: 'Event-Driven Microservices are vulnerable to dual-write failures when committing to DB and publishing to a broker separately.',
      suggestion: 'Enable `transactional-outbox` for guaranteed at-least-once event delivery.',
    });
  }

  // 5. Observability & AI-readiness tips
  if (blueprint.scale !== 'mvp' && !blueprint.infrastructure.observability.includes('opentelemetry')) {
    advice.push({
      code: 'ADD_OPENTELEMETRY',
      severity: 'tip',
      title: 'Add OpenTelemetry for production visibility',
      message: `For ${blueprint.scale} workloads, vendor-neutral OpenTelemetry tracing saves hours during incident debugging.`,
    });
  }

  if (!blueprint.extras.generateAiContext) {
    advice.push({
      code: 'AI_CONTEXT_TIP',
      severity: 'tip',
      title: 'Generate AI coding rules (`AGENTS.md`)',
      message:
        'Enabling AI Context generation embeds your architecture dependency rules so AI coding assistants never violate module boundaries.',
    });
  }

  if (arch && advice.length === 0) {
    advice.push({
      code: 'COHESIVE_BLUEPRINT',
      severity: 'tip',
      title: 'Well-balanced architecture configuration',
      message: `${arch.name} pairs smoothly with your selected ${blueprint.scale} scale, stack, and ${blueprint.designPatterns.length} design patterns.`,
    });
  }

  return advice;
}

/**
 * Recommends optimal architecture and design patterns for a given project type and scale.
 */
export function recommendStack(input: {
  projectType: ProjectType;
  scale: ProjectScale;
}): {
  architecture: ArchitectureId;
  designPatterns: DesignPatternId[];
  rationale: string;
} {
  if (input.projectType === 'frontend') {
    return {
      architecture: input.scale === 'mvp' ? 'layered' : 'feature-sliced-design',
      designPatterns:
        input.scale === 'mvp'
          ? ['atomic-design', 'schema-validation']
          : ['atomic-design', 'compound-components', 'server-actions-optimistic', 'state-machine', 'schema-validation'],
      rationale:
        input.scale === 'mvp'
          ? 'Layered + Atomic Design maximizes iteration speed for early frontend prototypes.'
          : 'Feature-Sliced Design (FSD) prevents frontend spaghetti while Compound Components & Optimistic UI deliver polished UX.',
    };
  }

  if (input.projectType === 'mobile') {
    return {
      architecture: 'clean-architecture',
      designPatterns: ['bloc-riverpod-udf', 'repository-uow', 'result-pattern', 'atomic-design', 'state-machine'],
      rationale:
        'Feature-first Clean Architecture paired with Riverpod/BLoC UDF and Result errors is the gold standard for maintainable mobile apps.',
    };
  }

  if (input.projectType === 'polyglot-monorepo') {
    return {
      architecture: 'modular-vertical-hybrid',
      designPatterns: [
        'result-pattern',
        'bff-gateway',
        'idempotency-key',
        'transactional-outbox',
        'schema-validation',
        'dependency-injection',
      ],
      rationale:
        'A Turborepo polyglot monorepo combining Modular Monolith boundaries, Vertical Slices, and contract-first BFF keeps multi-language teams fast and aligned.',
    };
  }

  if (input.scale === 'enterprise') {
    return {
      architecture: 'modular-vertical-hybrid',
      designPatterns: [
        'result-pattern',
        'cqrs',
        'domain-events',
        'transactional-outbox',
        'idempotency-key',
        'circuit-breaker',
        'dependency-injection',
        'schema-validation',
      ],
      rationale:
        'Modular Monolith + Vertical Slices delivers enterprise domain isolation with Outbox, Idempotency, and Circuit Breaker resilience — without premature microservices tax.',
    };
  }

  if (input.scale === 'mvp') {
    return {
      architecture: 'vertical-slice',
      designPatterns: ['result-pattern', 'schema-validation', 'dependency-injection'],
      rationale:
        'Vertical Slice Architecture keeps every feature self-contained so you can ship or pivot fast without over-engineering.',
    };
  }

  return {
    architecture: 'modular-vertical-hybrid',
    designPatterns: [
      'result-pattern',
      'cqrs',
      'domain-events',
      'dependency-injection',
      'idempotency-key',
      'schema-validation',
    ],
    rationale:
      'Modular Monolith + Vertical Slices is the 2026 industry consensus for startup growth: clean boundaries now, microservice-ready later.',
  };
}
