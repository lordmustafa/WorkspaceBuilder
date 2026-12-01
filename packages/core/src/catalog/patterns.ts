import type { DesignPatternDefinition } from '../types/index.js';

export const DESIGN_PATTERNS: DesignPatternDefinition[] = [
  // === Backend & Domain Patterns ===
  {
    id: 'result-pattern',
    name: 'Result / Either Pattern (Railway-Oriented)',
    nameAr: 'نمط Result / Either لمعالجة الأخطاء بأمان',
    category: 'backend-domain',
    popularity: 'essential',
    complexity: 'low',
    summary:
      'Returns explicit `Result<T, E>` values for expected domain failures instead of throwing exceptions for control flow.',
    summaryAr:
      'إرجاع نتيجة صريحة (نجاح أو خطأ معرّف بالنوع) بدل رمي Exceptions عشوائية لمنطق العمل.',
    solves: 'Hidden exception paths, leaky try/catch blocks, and untyped error handling.',
    bestForProjectTypes: ['backend', 'frontend', 'fullstack', 'mobile', 'polyglot-monorepo', 'cli', 'library'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
  },
  {
    id: 'cqrs',
    name: 'CQRS (Command Query Responsibility Segregation)',
    nameAr: 'فصل الأوامر عن الاستعلامات (CQRS)',
    category: 'backend-domain',
    popularity: 'high',
    complexity: 'medium',
    summary:
      'Separates write operations (Commands) from read operations (Queries) for clear intent and independent read/write optimization.',
    summaryAr:
      'فصل عمليات الكتابة (Commands) عن القراءة (Queries) لتحسين الأداء والوضوح والتوسع المستقل.',
    solves: 'Overloaded models trying to serve both complex writes and high-volume reporting reads.',
    bestForProjectTypes: ['backend', 'fullstack', 'polyglot-monorepo'],
    recommendedScales: ['startup', 'enterprise'],
  },
  {
    id: 'repository-uow',
    name: 'Repository & Unit of Work',
    nameAr: 'المستودع ووحدة العمل (Repository & Unit of Work)',
    category: 'backend-domain',
    popularity: 'essential',
    complexity: 'low',
    summary:
      'Abstracts persistence behind domain-centric repositories and coordinates multi-entity atomic transactions via Unit of Work.',
    summaryAr:
      'فصل منطق العمل عن تفاصيل قاعدة البيانات وإدارة المعاملات الذرية (Transactions) بشكل منظم.',
    solves: 'Tight coupling between business logic and ORM/SQL queries; partial commits.',
    bestForProjectTypes: ['backend', 'fullstack', 'mobile', 'polyglot-monorepo'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
  },
  {
    id: 'dependency-injection',
    name: 'Dependency Injection (Composition Root)',
    nameAr: 'حقن الاعتماديات (Dependency Injection)',
    category: 'backend-domain',
    popularity: 'essential',
    complexity: 'low',
    summary:
      'Wires dependencies explicitly in a single Composition Root (`container.ts`), enabling effortless mocking and zero global singletons.',
    summaryAr:
      'ربط المكونات والخدمات في نقطة تكوين مركزية لسهولة الاختبار وتقليل الترابط.',
    solves: 'Hard-coded dependencies, untestable singletons, and brittle initialization.',
    bestForProjectTypes: ['backend', 'frontend', 'fullstack', 'mobile', 'polyglot-monorepo', 'cli', 'library'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
  },
  {
    id: 'strategy',
    name: 'Strategy Pattern',
    nameAr: 'نمط الاستراتيجية (Strategy)',
    category: 'backend-domain',
    popularity: 'essential',
    complexity: 'low',
    summary:
      'Encapsulates interchangeable algorithms (pricing, payment gateways, storage drivers, auth modes) behind a shared interface.',
    summaryAr:
      'تبديل الخوارزميات أو المزوّدين أثناء التشغيل عبر واجهة موحّدة بدون سلاسل if/else ضخمة.',
    solves: 'Growing switch/if-else conditionals when adding new business variants or providers.',
    bestForProjectTypes: ['backend', 'frontend', 'fullstack', 'mobile', 'polyglot-monorepo', 'cli', 'library'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
  },
  {
    id: 'mediator',
    name: 'Mediator / Command Bus',
    nameAr: 'الوسيط وناقل الأوامر (Mediator / Command Bus)',
    category: 'backend-domain',
    popularity: 'high',
    complexity: 'medium',
    summary:
      'Dispatches commands and queries through a central bus with composable pipeline behaviors (validation, logging, transactions).',
    summaryAr:
      'توجيه الأوامر والاستعلامات عبر ناقل مركزي يدعم طبقات تحقق وتسجيل وأمان تلقائية.',
    solves: 'Controllers coupled to dozens of services and duplicated cross-cutting boilerplate.',
    bestForProjectTypes: ['backend', 'fullstack', 'polyglot-monorepo'],
    recommendedScales: ['startup', 'enterprise'],
  },
  {
    id: 'decorator-middleware',
    name: 'Decorator / Middleware Pipeline',
    nameAr: 'المزخرف وخط الأنابيب (Decorator / Middleware)',
    category: 'backend-domain',
    popularity: 'essential',
    complexity: 'low',
    summary:
      'Wraps handlers and services with composable layers for logging, caching, rate limiting, metrics, and authentication.',
    summaryAr:
      'تغليف الخدمات والطلبات بطبقات مرنة للتخزين المؤقت، التوثيق، الحماية، والتسجيل.',
    solves: 'Business functions polluted with telemetry, caching, and authorization boilerplate.',
    bestForProjectTypes: ['backend', 'fullstack', 'polyglot-monorepo', 'library'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
  },
  {
    id: 'factory-builder',
    name: 'Factory & Fluent Builder',
    nameAr: 'المصنع والباني (Factory & Builder)',
    category: 'backend-domain',
    popularity: 'high',
    complexity: 'low',
    summary:
      'Constructs complex validated domain objects and fluent test fixtures with clear defaults and invariants.',
    summaryAr:
      'إنشاء الكائنات المعقدة وبيانات الاختبار بأسلوب متسلسل نظيف يضمن صحة القيم.',
    solves: 'Telescoping constructors, partially initialized objects, and messy test setup.',
    bestForProjectTypes: ['backend', 'frontend', 'fullstack', 'mobile', 'polyglot-monorepo', 'library'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
  },
  {
    id: 'specification',
    name: 'Specification Pattern',
    nameAr: 'نمط المواصفات (Specification)',
    category: 'backend-domain',
    popularity: 'specialized',
    complexity: 'medium',
    summary:
      'Encapsulates business eligibility rules into composable predicates (`specA.and(specB).not()`).',
    summaryAr:
      'تجميع شروط وقواعد العمل في كائنات قابلة للتركيب وإعادة الاستخدام والاختبار.',
    solves: 'Duplicated complex filtering and business eligibility checks scattered across services.',
    bestForProjectTypes: ['backend', 'fullstack', 'polyglot-monorepo'],
    recommendedScales: ['startup', 'enterprise'],
  },
  {
    id: 'domain-events',
    name: 'Domain Events / Observer (Pub-Sub)',
    nameAr: 'أحداث المجال (Domain Events / Pub-Sub)',
    category: 'backend-domain',
    popularity: 'high',
    complexity: 'medium',
    summary:
      'Broadcasts domain facts (`OrderPlaced`, `UserRegistered`) so downstream modules react without tight coupling.',
    summaryAr:
      'إطلاق أحداث داخلية عند وقوع تغييرات مهمة لتفاعل الوحدات الأخرى بدون ترابط مباشر.',
    solves: 'One service directly calling 6 unrelated modules after a state change.',
    bestForProjectTypes: ['backend', 'fullstack', 'polyglot-monorepo'],
    recommendedScales: ['startup', 'enterprise'],
  },

  // === Distributed Systems & Cloud Resilience ===
  {
    id: 'transactional-outbox',
    name: 'Transactional Outbox Pattern',
    nameAr: 'صندوق الصادر الذري (Transactional Outbox)',
    category: 'distributed-resilience',
    popularity: 'high',
    complexity: 'high',
    summary:
      'Persists domain updates and outbound event messages in the exact same DB transaction, then relays them reliably via worker/CDC.',
    summaryAr:
      'حفظ البيانات والرسالة الخارجة بنفس معاملة قاعدة البيانات لمنع ضياع الأحداث عند الأعطال.',
    solves: 'The dual-write problem where DB commit succeeds but message broker publish fails.',
    bestForProjectTypes: ['backend', 'polyglot-monorepo'],
    recommendedScales: ['startup', 'enterprise'],
    requiresMessaging: true,
  },
  {
    id: 'saga',
    name: 'Saga Pattern (Orchestration & Compensation)',
    nameAr: 'نمط Saga للمعاملات الموزعة والتعويض',
    category: 'distributed-resilience',
    popularity: 'specialized',
    complexity: 'high',
    summary:
      'Coordinates multi-step workflows across services with automatic compensating rollback steps on failure.',
    summaryAr:
      'تنسيق العمليات متعددة الخطوات عبر خدمات مختلفة مع خطوات تعويضية تلقائية عند فشل أي خطوة.',
    solves: 'Distributed transactions across multiple databases without brittle Two-Phase Commit locks.',
    bestForProjectTypes: ['backend', 'polyglot-monorepo'],
    recommendedScales: ['enterprise'],
    requiresMessaging: true,
  },
  {
    id: 'idempotency-key',
    name: 'Idempotency Key Pattern',
    nameAr: 'مفتاح عدم التكرار (Idempotency Key)',
    category: 'distributed-resilience',
    popularity: 'essential',
    complexity: 'medium',
    summary:
      'Safely deduplicates retried mutations (payments, webhooks, order creation) using client-supplied idempotency keys.',
    summaryAr:
      'منع تنفيذ نفس الطلب مرتين عند إعادة المحاولة (مثل عمليات الدفع وإنشاء الطلبات).',
    solves: 'Double charges and duplicate records caused by network timeouts and client retries.',
    bestForProjectTypes: ['backend', 'fullstack', 'polyglot-monorepo'],
    recommendedScales: ['startup', 'enterprise'],
  },
  {
    id: 'circuit-breaker',
    name: 'Circuit Breaker & Retry with Backoff',
    nameAr: 'قاطع الدائرة وإعادة المحاولة الذكية (Circuit Breaker)',
    category: 'distributed-resilience',
    popularity: 'high',
    complexity: 'medium',
    summary:
      'Detects failing downstream dependencies, trips open to fail fast, and recovers smoothly using half-open probes + jittered retries.',
    summaryAr:
      'حماية النظام من الانهيار المتسلسل عند تعطل خدمة خارجية مع استعادة تدريجية تلقائية.',
    solves: 'Cascading outages and thread/connection exhaustion when an upstream API slows down.',
    bestForProjectTypes: ['backend', 'polyglot-monorepo'],
    recommendedScales: ['startup', 'enterprise'],
  },
  {
    id: 'bff-gateway',
    name: 'API Gateway / Backend-for-Frontend (BFF)',
    nameAr: 'بوابة API وطبقة BFF',
    category: 'distributed-resilience',
    popularity: 'high',
    complexity: 'medium',
    summary:
      'Aggregates downstream service calls into tailored, secure payloads per client type (Web, Mobile, External API).',
    summaryAr:
      'تجميع وتخصيص استجابات الخدمات الخلفية لكل نوع عميل (ويب، موبايل) في نقطة دخول منظمة.',
    solves: 'Chatty mobile/web clients making 10 parallel API calls and leaking internal topologies.',
    bestForProjectTypes: ['fullstack', 'polyglot-monorepo', 'backend'],
    recommendedScales: ['startup', 'enterprise'],
  },

  // === Frontend & Mobile Patterns ===
  {
    id: 'atomic-design',
    name: 'Atomic Design System (Atoms -> Organisms)',
    nameAr: 'نظام التصميم الذري (Atomic Design)',
    category: 'frontend-mobile',
    popularity: 'high',
    complexity: 'low',
    summary:
      'Structures pure, reusable UI primitives inside `shared/ui` into `atoms`, `molecules`, and `organisms` free of business logic.',
    summaryAr:
      'تقسيم مكونات الواجهة القابلة لإعادة الاستخدام إلى ذرات وجزيئات وكائنات بدون منطق أعمال.',
    solves: 'Inconsistent UI styling and duplicated button/input/card components across screens.',
    bestForProjectTypes: ['frontend', 'fullstack', 'mobile', 'polyglot-monorepo'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
  },
  {
    id: 'compound-components',
    name: 'Compound Components Pattern',
    nameAr: 'المكونات المركّبة (Compound Components)',
    category: 'frontend-mobile',
    popularity: 'high',
    complexity: 'medium',
    summary:
      'Builds flexible, headless UI components sharing implicit context (`<Tabs><Tabs.List /><Tabs.Panel /></Tabs>`).',
    summaryAr:
      'بناء مكونات واجهة مرنة تتشارك الحالة داخلياً بدون تمرير عشرات الخصائص (Props).',
    solves: 'Prop explosion and rigid UI component APIs that cannot adapt to layout variations.',
    bestForProjectTypes: ['frontend', 'fullstack', 'library', 'polyglot-monorepo'],
    recommendedScales: ['startup', 'enterprise'],
  },
  {
    id: 'server-actions-optimistic',
    name: 'Server-First & Optimistic UI Updates',
    nameAr: 'التحديث المتفائل وعمليات الخادم (Optimistic UI)',
    category: 'frontend-mobile',
    popularity: 'high',
    complexity: 'medium',
    summary:
      'Separates server cache state from local UI state and updates the UI optimistically with automatic rollback on failure.',
    summaryAr:
      'استجابة فورية للواجهة قبل انتهاء الطلب مع تراجع تلقائي عند حدوث خطأ.',
    solves: 'Sluggish interfaces waiting on network round-trips and out-of-sync client caches.',
    bestForProjectTypes: ['frontend', 'fullstack', 'mobile', 'polyglot-monorepo'],
    recommendedScales: ['startup', 'enterprise'],
  },
  {
    id: 'state-machine',
    name: 'Finite State Machine (FSM)',
    nameAr: 'آلة الحالات المحدودة (State Machine)',
    category: 'frontend-mobile',
    popularity: 'high',
    complexity: 'medium',
    summary:
      'Models multi-step flows (checkout, onboarding, uploads, order lifecycle) as explicit states and valid transitions.',
    summaryAr:
      'ضبط تدفقات العمل المعقدة بحالات وانتقالات صريحة تمنع الحالات المستحيلة والأخطاء.',
    solves: 'Impossible boolean flag combinations (`isLoading && isError && isSuccess`).',
    bestForProjectTypes: ['frontend', 'fullstack', 'backend', 'mobile', 'polyglot-monorepo'],
    recommendedScales: ['startup', 'enterprise'],
  },
  {
    id: 'bloc-riverpod-udf',
    name: 'Unidirectional Data Flow (Riverpod / BLoC)',
    nameAr: 'تدفق البيانات أحادي الاتجاه للموبايل (Riverpod / BLoC)',
    category: 'frontend-mobile',
    popularity: 'essential',
    complexity: 'medium',
    summary:
      'Predictable mobile state management where UI dispatches intents/events and subscribes to immutable state snapshots.',
    summaryAr:
      'إدارة حالة متوقعة وقابلة للاختبار لتطبيقات Flutter/الموبايل بتدفق بيانات أحادي الاتجاه.',
    solves: 'Unpredictable widget rebuilds and tangled UI/business state in mobile apps.',
    bestForProjectTypes: ['mobile', 'polyglot-monorepo'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
  },

  // === AI & Modern Engineering Patterns ===
  {
    id: 'ai-provider-adapter',
    name: 'Provider-Agnostic AI Gateway / Adapter',
    nameAr: 'محوّل الذكاء الاصطناعي المستقل عن المزوّد (AI Adapter)',
    category: 'ai-tooling',
    popularity: 'high',
    complexity: 'medium',
    summary:
      'Normalizes LLM calls (OpenAI, Anthropic, Gemini, Ollama) behind a unified interface with fallback routing and structured output.',
    summaryAr:
      'واجهة موحّدة للتعامل مع أي مزوّد ذكاء اصطناعي (OpenAI, Gemini, Claude, Ollama) بدون احتكار.',
    solves: 'Vendor lock-in when switching AI models, testing locally, or implementing fallbacks.',
    bestForProjectTypes: ['backend', 'fullstack', 'polyglot-monorepo', 'cli', 'library'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
  },
  {
    id: 'schema-validation',
    name: 'Schema-First Validation & Typed Env',
    nameAr: 'التحقق المعتمد على المخطط والإعدادات الموثّقة (Schema-First)',
    category: 'ai-tooling',
    popularity: 'essential',
    complexity: 'low',
    summary:
      'Validates environment variables, API inputs, and external payloads at the boundary with fail-fast typed schemas (Zod/Pydantic).',
    summaryAr:
      'فحص متغيرات البيئة ومدخلات الـ API عند نقطة الدخول لضمان أمان البيانات قبل المعالجة.',
    solves: 'Runtime `undefined` crashes in production caused by missing env vars or malformed payloads.',
    bestForProjectTypes: ['backend', 'frontend', 'fullstack', 'mobile', 'polyglot-monorepo', 'cli', 'library'],
    recommendedScales: ['mvp', 'startup', 'enterprise'],
  },
];

export function getPatternById(id: string): DesignPatternDefinition | undefined {
  return DESIGN_PATTERNS.find((p) => p.id === id);
}
