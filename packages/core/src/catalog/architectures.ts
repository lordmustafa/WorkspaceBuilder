import type { ArchitectureDefinition } from '../types/index.js';

export const ARCHITECTURES: ArchitectureDefinition[] = [
  {
    id: 'modular-vertical-hybrid',
    name: 'Modular Monolith + Vertical Slices (2026 Consensus)',
    nameAr: 'مونوليث معياري + شرائح عمودية (الأكثر توصية 2026)',
    scope: 'macro+micro',
    popularityRank: 1,
    summary:
      'Macro isolation by business domain modules (Bounded Contexts), with Vertical Slice features inside each module. Scales cleanly and extracts to microservices only when proven necessary.',
    summaryAr:
      'تقسيم النظام إلى وحدات أعمال معزولة (Modules) وبداخل كل وحدة شرائح عمودية لكل ميزة (Vertical Slices). أسرع بالتطوير وأسهل بالصيانة وقابل للتحول لـ Microservices مستقبلاً.',
    pros: [
      'Zero distributed-system tax while keeping strict domain boundaries',
      'Feature changes touch a single cohesive slice folder',
      'Clean public module contracts make future extraction trivial',
    ],
    tradeoffs: [
      'Requires enforcing module boundary rules in code review or linting',
      'Intentional light duplication across slices instead of premature shared abstractions',
    ],
    bestForProjectTypes: ['backend', 'fullstack', 'polyglot-monorepo', 'mobile'],
    recommendedScales: ['startup', 'enterprise'],
    dependencyRules: [
      'Modules communicate ONLY through their public module API (`public.ts` / events), never importing another module’s `internal/` or database tables.',
      'Inside a module, each vertical slice owns its handler, validator, and data query.',
      'Shared kernel (`shared/`) holds purely technical utilities (Result, logger, clock), never business logic.',
    ],
    recommendedPatterns: [
      'result-pattern',
      'cqrs',
      'domain-events',
      'dependency-injection',
      'schema-validation',
    ],
  },
  {
    id: 'modular-monolith',
    name: 'Modular Monolith',
    nameAr: 'المونوليث المعياري (Modular Monolith)',
    scope: 'macro',
    popularityRank: 2,
    summary:
      'Single deployable application logically split into strictly isolated domain modules with explicit public contracts and event-based cross-module communication.',
    summaryAr:
      'تطبيق واحد قابل للنشر مقسّم لوحدات مجالات عمل معزولة تماماً تتواصل عبر واجهات عامة وأحداث داخلية.',
    pros: [
      'Simple deployment, debugging, and ACID transactions',
      'Team autonomy per business module',
      'Natural stepping stone before microservices',
    ],
    tradeoffs: [
      'Single runtime scaling unit unless modules are later extracted',
      'Needs strict discipline to avoid turning into a Big Ball of Mud',
    ],
    bestForProjectTypes: ['backend', 'fullstack', 'polyglot-monorepo'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
    dependencyRules: [
      'Cross-module imports are restricted strictly to each module’s `index` / `public` entrypoint.',
      'Each module owns its own schema/models and exposes DTOs externally.',
    ],
    recommendedPatterns: ['repository-uow', 'domain-events', 'dependency-injection', 'result-pattern'],
  },
  {
    id: 'vertical-slice',
    name: 'Vertical Slice Architecture (VSA)',
    nameAr: 'معمارية الشرائح العمودية (Vertical Slice)',
    scope: 'micro',
    popularityRank: 3,
    summary:
      'Organizes code around features and use cases (`features/create-order/`) rather than technical layers. Every slice bundles endpoint, validation, logic, and data access together.',
    summaryAr:
      'تنظيم الكود حسب الميزات وحالات الاستخدام بدلاً من المجلدات التقنية. كل ميزة تحتوي كل ما تحتاجه بمكان واحد.',
    pros: [
      'High cohesion — add, edit, or delete a feature in one folder',
      'Eliminates jumping across 5 technical layers for small changes',
      'Allows each slice to pick the simplest implementation (SQL vs ORM)',
    ],
    tradeoffs: [
      'Can duplicate boilerplate if cross-cutting concerns lack a mediator/middleware pipeline',
    ],
    bestForProjectTypes: ['backend', 'fullstack', 'cli'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
    dependencyRules: [
      'Slices should not import directly from sibling slices; extract truly shared domain logic into `domain/` or `shared/`.',
      'Cross-cutting concerns (auth, logging, validation) run via middleware or mediator pipeline.',
    ],
    recommendedPatterns: ['cqrs', 'mediator', 'result-pattern', 'decorator-middleware', 'schema-validation'],
  },
  {
    id: 'feature-sliced-design',
    name: 'Feature-Sliced Design (FSD)',
    nameAr: 'تصميم شرائح الميزات للواجهات (Feature-Sliced Design)',
    scope: 'frontend',
    popularityRank: 4,
    summary:
      'The leading modern frontend architecture dividing UI code into 6 strict layers: `app`, `pages`, `widgets`, `features`, `entities`, and `shared` with downward-only imports.',
    summaryAr:
      'أشهر معمارية حديثة للـ Frontend تقسّم المشروع إلى 6 طبقات صارمة تمنع التشابك والاعتماديات الدائرية.',
    pros: [
      'Prevents component spaghetti and circular imports in large UIs',
      'Clear onboarding map for multiple frontend teams working in parallel',
      'Pairs naturally with Atomic Design in `shared/ui` and Server Actions',
    ],
    tradeoffs: [
      'Requires team familiarity with the 6 layers',
      'Overkill for tiny static sites or 2-screen prototypes',
    ],
    bestForProjectTypes: ['frontend', 'fullstack'],
    recommendedScales: ['startup', 'enterprise'],
    dependencyRules: [
      'Strict downward imports only: `app` -> `pages` -> `widgets` -> `features` -> `entities` -> `shared`.',
      'Slices on the same layer (e.g., two `features`) cannot directly import each other’s internals.',
      'Every slice exposes a Public API via its `index.ts`.',
    ],
    recommendedPatterns: [
      'atomic-design',
      'compound-components',
      'server-actions-optimistic',
      'state-machine',
      'schema-validation',
    ],
  },
  {
    id: 'clean-architecture',
    name: 'Clean Architecture',
    nameAr: 'المعمارية النظيفة (Clean Architecture)',
    scope: 'macro',
    popularityRank: 5,
    summary:
      'Concentric ring architecture (`domain` -> `application` -> `infrastructure` -> `presentation`) keeping core business rules 100% independent of frameworks and databases.',
    summaryAr:
      'معمارية دائرية تفصل قواعد العمل تماماً عن قواعد البيانات وأطر العمل لسهولة الاختبار والصيانة الطويلة.',
    pros: [
      'Core business logic is framework-agnostic and trivially unit-testable',
      'Widely understood standard across Backend and Flutter/Mobile teams',
      'Protects long-lived systems from vendor and framework churn',
    ],
    tradeoffs: [
      'More files and mapping boilerplate for simple CRUD endpoints',
    ],
    bestForProjectTypes: ['backend', 'mobile', 'fullstack', 'library'],
    recommendedScales: ['startup', 'enterprise'],
    dependencyRules: [
      'Dependencies always point INWARD: `presentation` & `infrastructure` -> `application` -> `domain`.',
      '`domain/` has zero external framework, HTTP, or database imports.',
      '`application/` depends only on `domain/` and abstract interfaces (ports/repositories).',
    ],
    recommendedPatterns: [
      'repository-uow',
      'dependency-injection',
      'result-pattern',
      'factory-builder',
      'bloc-riverpod-udf',
    ],
  },
  {
    id: 'hexagonal',
    name: 'Hexagonal Architecture (Ports & Adapters)',
    nameAr: 'المعمارية السداسية (Ports & Adapters)',
    scope: 'macro',
    popularityRank: 6,
    summary:
      'Isolates the core domain behind explicit Inbound Ports (use cases) and Outbound Ports (persistence, messaging, external APIs) implemented by swappable Adapters.',
    summaryAr:
      'عزل منطق العمل بالكامل خلف منافذ (Ports) ومحوّلات قابلة للاستبدال (Adapters) لقواعد البيانات والخدمات الخارجية.',
    pros: [
      'Swap databases, AI providers, or HTTP frameworks without touching business logic',
      'Ideal for Go, Rust, Java, and TypeScript services with heavy integrations',
      'Clean boundary testing using in-memory adapters',
    ],
    tradeoffs: [
      'Requires defining port interfaces and adapter mappers upfront',
    ],
    bestForProjectTypes: ['backend', 'cli', 'library', 'polyglot-monorepo'],
    recommendedScales: ['startup', 'enterprise'],
    dependencyRules: [
      '`core/` defines domain models plus `ports/inbound` and `ports/outbound` interfaces.',
      '`adapters/inbound` (HTTP, CLI, Queue) invoke inbound ports.',
      '`adapters/outbound` (Postgres, Redis, Stripe, LLM) implement outbound ports.',
    ],
    recommendedPatterns: [
      'dependency-injection',
      'strategy',
      'result-pattern',
      'ai-provider-adapter',
      'circuit-breaker',
    ],
  },
  {
    id: 'ddd',
    name: 'Domain-Driven Design (DDD)',
    nameAr: 'التصميم الموجّه بالمجال (DDD)',
    scope: 'macro+micro',
    popularityRank: 7,
    summary:
      'Models complex business domains using Bounded Contexts, Aggregates, Entities, Value Objects, Domain Services, Specifications, and Domain Events.',
    summaryAr:
      'تمثيل المجالات التجارية المعقدة بدقة باستخدام Bounded Contexts و Aggregates و Value Objects والأحداث.',
    pros: [
      'Aligns codebase terminology 1-to-1 with business experts',
      'Prevents invalid domain states via Value Objects and Aggregate invariants',
      'Built for fintech, healthcare, logistics, and ERP complexity',
    ],
    tradeoffs: [
      'High modeling investment — avoid for simple CRUD apps',
    ],
    bestForProjectTypes: ['backend', 'polyglot-monorepo'],
    recommendedScales: ['enterprise'],
    dependencyRules: [
      'External mutations only enter through Aggregate Roots enforcing invariants.',
      'Value Objects are immutable and self-validating.',
      'Cross-context integration uses Domain Events and Anti-Corruption Layers (ACL).',
    ],
    recommendedPatterns: [
      'domain-events',
      'specification',
      'repository-uow',
      'result-pattern',
      'factory-builder',
      'transactional-outbox',
    ],
  },
  {
    id: 'microservices-eda',
    name: 'Event-Driven Microservices',
    nameAr: 'الخدمات المصغّرة الموجّهة بالأحداث (Event-Driven Microservices)',
    scope: 'macro',
    popularityRank: 8,
    summary:
      'Independently deployable domain services communicating asynchronously via event brokers, fronted by an API Gateway / BFF with full resilience patterns.',
    summaryAr:
      'خدمات مستقلة تماماً تتواصل لا تزامنياً عبر وسطاء الرسائل (Kafka/RabbitMQ) مع بوابة API وحماية ضد الأعطال.',
    pros: [
      'Independent scaling, deployment, and polyglot technology per service',
      'Fault isolation and high throughput for large organizations',
    ],
    tradeoffs: [
      'High operational overhead: distributed tracing, Sagas, Outbox, eventual consistency',
      'Not recommended for solo founders or early MVPs',
    ],
    bestForProjectTypes: ['backend', 'polyglot-monorepo'],
    recommendedScales: ['enterprise'],
    dependencyRules: [
      'Each service owns its own private database — zero shared DB tables across services.',
      'Async integration contracts live in `contracts/events/` with versioned schemas.',
      'Every state-changing event publication uses the Transactional Outbox pattern.',
    ],
    recommendedPatterns: [
      'transactional-outbox',
      'saga',
      'idempotency-key',
      'circuit-breaker',
      'bff-gateway',
      'cqrs',
    ],
  },
  {
    id: 'layered',
    name: 'Layered / N-Tier (Pragmatic Classic)',
    nameAr: 'المعمارية الطبقية الكلاسيكية (Layered / N-Tier)',
    scope: 'macro',
    popularityRank: 9,
    summary:
      'Classic horizontal layering (`routes/controllers` -> `services` -> `repositories/models`) optimized for speed of delivery on MVPs and straightforward services.',
    summaryAr:
      'تقسيم طبقي بسيط ومألوف (Controllers -> Services -> Data) سريع جداً للـ MVP والمشاريع الصغيرة.',
    pros: [
      'Instant familiarity for every developer',
      'Minimal ceremony and rapid prototyping speed',
    ],
    tradeoffs: [
      'Services tend to become bloated ("god services") as features grow past ~15–20 endpoints',
    ],
    bestForProjectTypes: ['backend', 'frontend', 'fullstack', 'cli'],
    recommendedScales: ['mvp', 'startup'],
    dependencyRules: [
      'Strict top-down calls: Controllers -> Services -> Repositories.',
      'Controllers handle HTTP/validation only; business rules live in Services.',
    ],
    recommendedPatterns: ['repository-uow', 'decorator-middleware', 'schema-validation', 'result-pattern'],
  },
];

export function getArchitectureById(id: string): ArchitectureDefinition | undefined {
  return ARCHITECTURES.find((a) => a.id === id);
}
