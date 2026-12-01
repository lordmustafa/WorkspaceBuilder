import type { GeneratedFile, WorkspaceBlueprint } from '../types/index.js';

function buildDockerfile(blueprint: WorkspaceBlueprint): string {
  const primary = blueprint.languages[0] ?? 'typescript';
  if (primary === 'python') {
    return `# Multi-stage production Dockerfile (Python 3.12 + uv)
FROM python:3.12-slim AS builder
WORKDIR /app
RUN pip install --no-cache-dir uv
COPY pyproject.toml ./
RUN uv pip install --system --no-cache .
COPY src ./src

FROM python:3.12-slim AS runtime
WORKDIR /app
RUN useradd -m appuser
COPY --from=builder /usr/local /usr/local
COPY --from=builder /app/src ./src
USER appuser
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')"
CMD ["uvicorn", "${blueprint.projectName.replace(/-/g, '_')}.main:app", "--host", "0.0.0.0", "--port", "8000"]
`;
  }
  if (primary === 'go') {
    return `# Multi-stage distroless Go Dockerfile
FROM golang:1.23-alpine AS builder
WORKDIR /app
COPY go.mod ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /server ./cmd/server

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=builder /server /server
EXPOSE 8080
ENTRYPOINT ["/server"]
`;
  }
  if (primary === 'rust') {
    return `# Multi-stage Rust Dockerfile
FROM rust:1.84-slim AS builder
WORKDIR /app
COPY Cargo.toml ./
COPY src ./src
RUN cargo build --release

FROM debian:bookworm-slim
RUN useradd -m appuser
COPY --from=builder /app/target/release/${blueprint.projectName} /usr/local/bin/app
USER appuser
EXPOSE 8080
CMD ["app"]
`;
  }
  return `# Multi-stage production Dockerfile (Node 22 + pnpm)
FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY package.json ./
RUN pnpm install --frozen-lockfile || pnpm install
COPY . .
RUN pnpm build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S app && adduser -S app -G app
COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
USER app
EXPOSE 3001
CMD ["node", "dist/index.js"]
`;
}

function buildDockerCompose(blueprint: WorkspaceBlueprint): string {
  const services: string[] = [];
  const dbs = blueprint.infrastructure.databases;
  const msg = blueprint.infrastructure.messaging;

  if (dbs.includes('postgresql')) {
    services.push(`  postgres:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:-postgres}
      POSTGRES_DB: ${blueprint.projectName.replace(/-/g, '_')}
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 3s
      retries: 5
    volumes:
      - pgdata:/var/lib/postgresql/data`);
  }

  if (dbs.includes('mysql')) {
    services.push(`  mysql:
    image: mysql:8.4
    environment:
      MYSQL_ROOT_PASSWORD: \${MYSQL_PASSWORD:-mysql}
      MYSQL_DATABASE: ${blueprint.projectName.replace(/-/g, '_')}
    ports:
      - "3306:3306"`);
  }

  if (dbs.includes('mongodb')) {
    services.push(`  mongo:
    image: mongo:8
    ports:
      - "27017:27017"`);
  }

  if (dbs.includes('redis') || msg.includes('bullmq')) {
    services.push(`  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 5`);
  }

  if (msg.includes('kafka')) {
    services.push(`  redpanda:
    image: redpandadata/redpanda:v24.3.1
    command: ["redpanda", "start", "--smp", "1", "--overprovisioned", "--kafka-addr", "PLAINTEXT://0.0.0.0:9092", "--advertise-kafka-addr", "PLAINTEXT://localhost:9092"]
    ports:
      - "9092:9092"`);
  }

  if (msg.includes('rabbitmq')) {
    services.push(`  rabbitmq:
    image: rabbitmq:4-management-alpine
    ports:
      - "5672:5672"
      - "15672:15672"`);
  }

  if (msg.includes('nats')) {
    services.push(`  nats:
    image: nats:2.10-alpine
    command: ["-js"]
    ports:
      - "4222:4222"`);
  }

  if (blueprint.infrastructure.observability.includes('opentelemetry')) {
    services.push(`  otel-collector:
    image: otel/opentelemetry-collector:0.119.0
    ports:
      - "4317:4317"
      - "4318:4318"`);
  }

  if (services.length === 0) {
    services.push(`  app:
    build: .
    ports:
      - "3001:3001"
    env_file:
      - .env`);
  }

  const volumes = dbs.includes('postgresql') ? `\nvolumes:\n  pgdata:\n` : '';
  return `services:\n${services.join('\n\n')}\n${volumes}`;
}

function buildEnvExample(blueprint: WorkspaceBlueprint): string {
  const lines = [
    `# ${blueprint.projectName} — Environment Variables`,
    `NODE_ENV=development`,
    `PORT=3001`,
    `LOG_LEVEL=info`,
  ];

  const dbName = blueprint.projectName.replace(/-/g, '_');
  if (blueprint.infrastructure.databases.includes('postgresql')) {
    lines.push(`DATABASE_URL=postgresql://postgres:postgres@localhost:5432/${dbName}`);
  }
  if (blueprint.infrastructure.databases.includes('mysql')) {
    lines.push(`MYSQL_URL=mysql://root:mysql@localhost:3306/${dbName}`);
  }
  if (blueprint.infrastructure.databases.includes('mongodb')) {
    lines.push(`MONGODB_URI=mongodb://localhost:27017/${dbName}`);
  }
  if (blueprint.infrastructure.databases.includes('redis') || blueprint.infrastructure.messaging.includes('bullmq')) {
    lines.push(`REDIS_URL=redis://localhost:6379`);
  }
  if (blueprint.infrastructure.messaging.includes('kafka')) {
    lines.push(`KAFKA_BROKERS=localhost:9092`);
  }
  if (blueprint.infrastructure.messaging.includes('rabbitmq')) {
    lines.push(`RABBITMQ_URL=amqp://guest:guest@localhost:5672`);
  }
  if (blueprint.infrastructure.messaging.includes('nats')) {
    lines.push(`NATS_URL=nats://localhost:4222`);
  }
  if (blueprint.infrastructure.auth === 'jwt') {
    lines.push(`JWT_ACCESS_SECRET=replace-with-strong-secret-min-32-chars`);
    lines.push(`JWT_REFRESH_SECRET=replace-with-strong-refresh-secret`);
  }
  if (blueprint.infrastructure.auth === 'oauth2') {
    lines.push(`OIDC_ISSUER_URL=https://auth.example.com`);
    lines.push(`OIDC_CLIENT_ID=replace-me`);
    lines.push(`OIDC_CLIENT_SECRET=replace-me`);
  }
  if (blueprint.infrastructure.observability.includes('opentelemetry')) {
    lines.push(`OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318`);
    lines.push(`OTEL_SERVICE_NAME=${blueprint.projectName}`);
  }
  if (blueprint.designPatterns.includes('ai-provider-adapter')) {
    lines.push(`AI_PROVIDER=openai # openai | anthropic | gemini | ollama`);
    lines.push(`AI_MODEL=gpt-4o-mini`);
    lines.push(`AI_API_KEY=replace-me`);
  }

  return lines.join('\n') + '\n';
}

function buildGithubActions(blueprint: WorkspaceBlueprint): string {
  const primary = blueprint.languages[0] ?? 'typescript';
  const steps =
    primary === 'python'
      ? `      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install uv && uv pip install --system ".[dev]"
      - run: ruff check .
      - run: pytest`
      : primary === 'go'
        ? `      - uses: actions/setup-go@v5
        with:
          go-version: "1.23"
      - run: go vet ./...
      - run: go test -race ./...`
        : primary === 'rust'
          ? `      - uses: dtolnay/rust-toolchain@stable
      - run: cargo fmt --check
      - run: cargo test`
          : primary === 'dart'
            ? `      - uses: subosito/flutter-action@v2
        with:
          channel: stable
      - run: flutter pub get
      - run: flutter analyze
      - run: flutter test`
            : `      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm build`;

  return `name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
${steps}
`;
}

export function generateInfrastructureFiles(blueprint: WorkspaceBlueprint): GeneratedFile[] {
  const files: GeneratedFile[] = [];

  // Universal quality & hygiene files
  files.push(
    {
      path: '.env.example',
      category: 'config',
      description: 'Documented environment variables template matching selected infrastructure',
      content: buildEnvExample(blueprint),
    },
    {
      path: '.editorconfig',
      category: 'config',
      description: 'Consistent cross-IDE formatting rules',
      content: `root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true
indent_style = space
indent_size = 2

[*.py]
indent_size = 4

[*.go]
indent_style = tab
`,
    },
    {
      path: '.gitignore',
      category: 'config',
      description: 'Tailored gitignore for selected languages and secrets',
      content: `# Dependencies & build outputs
node_modules/
dist/
.next/
build/
target/
__pycache__/
.venv/
.dart_tool/
bin/
obj/

# Secrets & local env
.env
.env.local
.env.*.local

# Logs & OS files
*.log
.DS_Store
Thumbs.db
coverage/
`,
    }
  );

  if (blueprint.infrastructure.containers.includes('docker')) {
    files.push(
      {
        path: 'Dockerfile',
        category: 'infrastructure',
        description: 'Production multi-stage container build',
        content: buildDockerfile(blueprint),
      },
      {
        path: 'docker-compose.yml',
        category: 'infrastructure',
        description: 'Local infrastructure stack wired with selected DBs, cache, and brokers',
        content: buildDockerCompose(blueprint),
      },
      {
        path: '.dockerignore',
        category: 'infrastructure',
        description: 'Keeps container build context lean and secure',
        content: `node_modules\ndist\n.git\n.env\n*.log\ncoverage\n`,
      }
    );
  }

  if (blueprint.infrastructure.containers.includes('kubernetes')) {
    files.push({
      path: 'infra/k8s/deployment.yaml',
      category: 'infrastructure',
      description: 'Kubernetes Deployment + Service + Readiness/Liveness probes',
      content: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${blueprint.projectName}
spec:
  replicas: 2
  selector:
    matchLabels:
      app: ${blueprint.projectName}
  template:
    metadata:
      labels:
        app: ${blueprint.projectName}
    spec:
      containers:
        - name: ${blueprint.projectName}
          image: ghcr.io/org/${blueprint.projectName}:latest
          ports:
            - containerPort: 3001
          readinessProbe:
            httpGet:
              path: /ready
              port: 3001
            initialDelaySeconds: 5
          livenessProbe:
            httpGet:
              path: /health
              port: 3001
            initialDelaySeconds: 10
          resources:
            requests:
              cpu: "100m"
              memory: "128Mi"
            limits:
              cpu: "500m"
              memory: "512Mi"
---
apiVersion: v1
kind: Service
metadata:
  name: ${blueprint.projectName}
spec:
  selector:
    app: ${blueprint.projectName}
  ports:
    - port: 80
      targetPort: 3001
`,
    });
  }

  if (blueprint.infrastructure.containers.includes('terraform')) {
    files.push({
      path: 'infra/terraform/main.tf',
      category: 'infrastructure',
      description: 'Modular Terraform Infrastructure-as-Code entry point',
      content: `terraform {
  required_version = ">= 1.9.0"
}

variable "project_name" {
  type    = string
  default = "${blueprint.projectName}"
}

variable "environment" {
  type    = string
  default = "staging"
}

output "workspace_tag" {
  value = "\${var.project_name}-\${var.environment}"
}
`,
    });
  }

  if (blueprint.infrastructure.cicd.includes('github-actions')) {
    files.push({
      path: '.github/workflows/ci.yml',
      category: 'ci-cd',
      description: 'GitHub Actions CI pipeline for linting, typechecking, testing, and builds',
      content: buildGithubActions(blueprint),
    });
  }

  if (blueprint.infrastructure.cicd.includes('gitlab-ci')) {
    files.push({
      path: '.gitlab-ci.yml',
      category: 'ci-cd',
      description: 'GitLab CI multi-stage pipeline',
      content: `stages:
  - verify
  - build

verify:
  stage: verify
  image: node:22-alpine
  script:
    - corepack enable
    - pnpm install
    - pnpm test
    - pnpm build
`,
    });
  }

  if (blueprint.infrastructure.observability.includes('opentelemetry')) {
    files.push({
      path: 'infra/observability/otel-config.yaml',
      category: 'infrastructure',
      description: 'OpenTelemetry Collector pipeline configuration',
      content: `receivers:
  otlp:
    protocols:
      grpc:
      http:

exporters:
  debug:
    verbosity: basic

service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [debug]
    metrics:
      receivers: [otlp]
      exporters: [debug]
`,
    });
  }

  return files;
}
