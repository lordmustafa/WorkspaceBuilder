import type {
  AuthId,
  CicdId,
  ContainerId,
  DatabaseId,
  MessagingId,
  ObservabilityId,
  TestingId,
} from '../types/index.js';

export interface InfraOption<T extends string> {
  id: T;
  name: string;
  nameAr: string;
  description: string;
  defaultPort?: number;
}

export const DATABASES: InfraOption<DatabaseId>[] = [
  { id: 'postgresql', name: 'PostgreSQL 17', nameAr: 'PostgreSQL', description: 'Primary relational database with JSONB & ACID reliability.', defaultPort: 5432 },
  { id: 'mysql', name: 'MySQL 8.4', nameAr: 'MySQL', description: 'Widely deployed relational database.', defaultPort: 3306 },
  { id: 'mongodb', name: 'MongoDB 8', nameAr: 'MongoDB', description: 'Document database for flexible schemas.', defaultPort: 27017 },
  { id: 'sqlite', name: 'SQLite / LibSQL', nameAr: 'SQLite', description: 'Zero-ops embedded relational database for MVPs & edge.', defaultPort: undefined },
  { id: 'redis', name: 'Redis 7 / Valkey', nameAr: 'Redis / Valkey', description: 'In-memory cache, rate limiting, sessions, and idempotency locks.', defaultPort: 6379 },
];

export const MESSAGING: InfraOption<MessagingId>[] = [
  { id: 'kafka', name: 'Apache Kafka / Redpanda', nameAr: 'Kafka / Redpanda', description: 'High-throughput event streaming log for EDA & Outbox.', defaultPort: 9092 },
  { id: 'rabbitmq', name: 'RabbitMQ', nameAr: 'RabbitMQ', description: 'Flexible AMQP message broker for task queues & routing.', defaultPort: 5672 },
  { id: 'bullmq', name: 'BullMQ (Redis Queues)', nameAr: 'BullMQ', description: 'Durable background jobs and scheduled workers over Redis.' },
  { id: 'nats', name: 'NATS JetStream', nameAr: 'NATS JetStream', description: 'Ultra-lightweight cloud-native pub/sub and streaming.', defaultPort: 4222 },
];

export const CONTAINERS: InfraOption<ContainerId>[] = [
  { id: 'docker', name: 'Docker & Compose', nameAr: 'Docker + Compose', description: 'Multi-stage production Dockerfile + local docker-compose stack.' },
  { id: 'kubernetes', name: 'Kubernetes Manifests', nameAr: 'Kubernetes', description: 'Deployment, Service, Ingress, and HPA manifests under `infra/k8s/`.' },
  { id: 'terraform', name: 'Terraform IaC Skeleton', nameAr: 'Terraform', description: 'Modular Infrastructure-as-Code starter under `infra/terraform/`.' },
];

export const CICD_OPTIONS: InfraOption<CicdId>[] = [
  { id: 'github-actions', name: 'GitHub Actions', nameAr: 'GitHub Actions', description: 'Lint, typecheck, test, and container build CI workflow.' },
  { id: 'gitlab-ci', name: 'GitLab CI', nameAr: 'GitLab CI', description: 'Multi-stage `.gitlab-ci.yml` pipeline.' },
];

export const OBSERVABILITY_OPTIONS: InfraOption<ObservabilityId>[] = [
  { id: 'opentelemetry', name: 'OpenTelemetry (Traces & Metrics)', nameAr: 'OpenTelemetry', description: 'Vendor-neutral distributed tracing & metrics instrumentation.' },
  { id: 'structured-logging', name: 'Structured JSON Logging', nameAr: 'تسجيل منظم (JSON Logs)', description: 'Correlation-ID structured logging (Pino / Structlog / Tracing).' },
  { id: 'healthchecks', name: 'Health & Readiness Probes', nameAr: 'نقاط فحص الصحة (/health)', description: 'Kubernetes/Docker-ready `/health` and `/ready` endpoints.' },
];

export const AUTH_OPTIONS: InfraOption<AuthId>[] = [
  { id: 'jwt', name: 'JWT (Access + Refresh)', nameAr: 'JWT Bearer', description: 'Stateless access/refresh token auth with role guards.' },
  { id: 'oauth2', name: 'OAuth 2.0 / OIDC', nameAr: 'OAuth 2.0 / OIDC', description: 'Federated SSO / social login architecture.' },
  { id: 'session', name: 'HttpOnly Sessions', nameAr: 'جلسات مشفرة (Sessions)', description: 'Server-side session cookies backed by Redis/DB.' },
  { id: 'none', name: 'None / Public', nameAr: 'بدون مصادقة', description: 'No built-in authentication layer.' },
];

export const TESTING_OPTIONS: InfraOption<TestingId>[] = [
  { id: 'unit', name: 'Unit Tests', nameAr: 'اختبارات الوحدة (Unit)', description: 'Fast isolated domain and pattern tests.' },
  { id: 'integration', name: 'Integration Tests', nameAr: 'اختبارات التكامل (Integration)', description: 'API route, DB, and adapter integration test harness.' },
  { id: 'e2e', name: 'End-to-End Tests', nameAr: 'اختبارات شاملة (E2E)', description: 'Full user-journey test configuration (Playwright / Supertest).' },
];
