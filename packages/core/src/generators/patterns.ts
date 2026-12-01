import type { DesignPatternId, GeneratedFile, LanguageId, WorkspaceBlueprint } from '../types/index.js';

function joinPath(baseDir: string, rel: string): string {
  return baseDir ? `${baseDir}/${rel}` : rel;
}

function generateTsPatternFile(pattern: DesignPatternId, baseDir: string): GeneratedFile | null {
  switch (pattern) {
    case 'result-pattern':
      return {
        path: joinPath(baseDir, 'patterns/result.ts'),
        category: 'pattern',
        description: 'Result / Either pattern (Railway-Oriented Programming) for explicit typed errors',
        content: `export type Result<T, E = AppError> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export interface AppError {
  readonly code: string;
  readonly message: string;
  readonly statusCode?: number;
  readonly details?: Record<string, unknown>;
}

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

export const err = <E = AppError>(error: E): Result<never, E> => ({ ok: false, error });

export function mapResult<T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E> {
  return result.ok ? ok(fn(result.value)) : result;
}

export async function andThenAsync<T, U, E>(
  result: Result<T, E>,
  fn: (value: T) => Promise<Result<U, E>>
): Promise<Result<U, E>> {
  return result.ok ? fn(result.value) : result;
}
`,
      };

    case 'cqrs':
      return {
        path: joinPath(baseDir, 'patterns/cqrs.ts'),
        category: 'pattern',
        description: 'CQRS Command & Query contracts separating writes from reads',
        content: `export interface Command<TResult = void> {
  readonly type: string;
  readonly correlationId?: string;
  readonly _resultType?: TResult;
}

export interface Query<TResult> {
  readonly type: string;
  readonly _resultType?: TResult;
}

export interface CommandHandler<TCommand extends Command<TResult>, TResult = void> {
  execute(command: TCommand): Promise<TResult>;
}

export interface QueryHandler<TQuery extends Query<TResult>, TResult> {
  execute(query: TQuery): Promise<TResult>;
}
`,
      };

    case 'mediator':
      return {
        path: joinPath(baseDir, 'patterns/mediator.ts'),
        category: 'pattern',
        description: 'In-process Mediator / Command Bus with pipeline middleware behaviors',
        content: `export type PipelineBehavior = (
  request: { type: string; payload: unknown },
  next: () => Promise<unknown>
) => Promise<unknown>;

export type RequestHandler<TReq = unknown, TRes = unknown> = (payload: TReq) => Promise<TRes>;

export class Mediator {
  private readonly handlers = new Map<string, RequestHandler>();
  private readonly behaviors: PipelineBehavior[] = [];

  register<TReq, TRes>(type: string, handler: RequestHandler<TReq, TRes>): void {
    this.handlers.set(type, handler as RequestHandler);
  }

  use(behavior: PipelineBehavior): void {
    this.behaviors.push(behavior);
  }

  async send<TReq, TRes>(type: string, payload: TReq): Promise<TRes> {
    const handler = this.handlers.get(type);
    if (!handler) {
      throw new Error(\`No mediator handler registered for "\${type}"\`);
    }

    const invoke = this.behaviors.reduceRight<() => Promise<unknown>>(
      (next, behavior) => () => behavior({ type, payload }, next),
      () => handler(payload)
    );

    return (await invoke()) as TRes;
  }
}
`,
      };

    case 'repository-uow':
      return {
        path: joinPath(baseDir, 'patterns/repository.ts'),
        category: 'pattern',
        description: 'Generic Repository port and Unit of Work transactional boundary',
        content: `export interface Repository<TEntity, TId = string> {
  findById(id: TId): Promise<TEntity | null>;
  findAll(): Promise<TEntity[]>;
  save(entity: TEntity): Promise<void>;
  delete(id: TId): Promise<void>;
}

export interface UnitOfWork {
  runInTransaction<T>(work: () => Promise<T>): Promise<T>;
}

export class InMemoryRepository<TEntity extends { id: string }> implements Repository<TEntity, string> {
  protected readonly store = new Map<string, TEntity>();

  async findById(id: string): Promise<TEntity | null> {
    return this.store.get(id) ?? null;
  }

  async findAll(): Promise<TEntity[]> {
    return [...this.store.values()];
  }

  async save(entity: TEntity): Promise<void> {
    this.store.set(entity.id, entity);
  }

  async delete(id: string): Promise<void> {
    this.store.delete(id);
  }
}
`,
      };

    case 'dependency-injection':
      return {
        path: joinPath(baseDir, 'patterns/container.ts'),
        category: 'pattern',
        description: 'Lightweight typed Dependency Injection Composition Root',
        content: `export type Factory<T> = (container: ServiceContainer) => T;

export class ServiceContainer {
  private readonly factories = new Map<symbol, { factory: Factory<unknown>; singleton: boolean }>();
  private readonly singletons = new Map<symbol, unknown>();

  registerSingleton<T>(token: symbol, factory: Factory<T>): void {
    this.factories.set(token, { factory, singleton: true });
  }

  registerTransient<T>(token: symbol, factory: Factory<T>): void {
    this.factories.set(token, { factory, singleton: false });
  }

  resolve<T>(token: symbol): T {
    const entry = this.factories.get(token);
    if (!entry) {
      throw new Error(\`Service not registered for token: \${String(token)}\`);
    }
    if (entry.singleton) {
      if (!this.singletons.has(token)) {
        this.singletons.set(token, entry.factory(this));
      }
      return this.singletons.get(token) as T;
    }
    return entry.factory(this) as T;
  }
}
`,
      };

    case 'strategy':
      return {
        path: joinPath(baseDir, 'patterns/strategy.ts'),
        category: 'pattern',
        description: 'Typed Strategy Registry for pluggable runtime algorithms',
        content: `export interface Strategy<TInput, TOutput> {
  readonly key: string;
  execute(input: TInput): Promise<TOutput> | TOutput;
}

export class StrategyRegistry<TInput, TOutput> {
  private readonly strategies = new Map<string, Strategy<TInput, TOutput>>();

  register(strategy: Strategy<TInput, TOutput>): this {
    this.strategies.set(strategy.key, strategy);
    return this;
  }

  resolve(key: string): Strategy<TInput, TOutput> {
    const strategy = this.strategies.get(key);
    if (!strategy) {
      throw new Error(\`Unknown strategy "\${key}". Available: \${[...this.strategies.keys()].join(', ')}\`);
    }
    return strategy;
  }
}
`,
      };

    case 'decorator-middleware':
      return {
        path: joinPath(baseDir, 'patterns/middleware.ts'),
        category: 'pattern',
        description: 'Composable async Decorator / Middleware pipeline',
        content: `export type Middleware<TContext> = (ctx: TContext, next: () => Promise<void>) => Promise<void>;

export function composeMiddleware<TContext>(middlewares: Middleware<TContext>[]): Middleware<TContext> {
  return async (ctx, finalNext) => {
    let index = -1;
    async function dispatch(i: number): Promise<void> {
      if (i <= index) throw new Error('next() called multiple times');
      index = i;
      const fn = i === middlewares.length ? finalNext : middlewares[i];
      if (!fn) return;
      await fn(ctx, () => dispatch(i + 1));
    }
    await dispatch(0);
  };
}
`,
      };

    case 'factory-builder':
      return {
        path: joinPath(baseDir, 'patterns/builder.ts'),
        category: 'pattern',
        description: 'Fluent Builder & Factory base for validated domain entities and test fixtures',
        content: `export abstract class FluentBuilder<TState extends Record<string, unknown>, TResult> {
  protected state: Partial<TState>;

  constructor(defaults: Partial<TState> = {}) {
    this.state = { ...defaults };
  }

  with<K extends keyof TState>(key: K, value: TState[K]): this {
    this.state[key] = value;
    return this;
  }

  abstract build(): TResult;
}
`,
      };

    case 'specification':
      return {
        path: joinPath(baseDir, 'patterns/specification.ts'),
        category: 'pattern',
        description: 'Composable Specification pattern for domain eligibility rules',
        content: `export abstract class Specification<T> {
  abstract isSatisfiedBy(candidate: T): boolean;

  and(other: Specification<T>): Specification<T> {
    return new AndSpecification(this, other);
  }

  or(other: Specification<T>): Specification<T> {
    return new OrSpecification(this, other);
  }

  not(): Specification<T> {
    return new NotSpecification(this);
  }
}

class AndSpecification<T> extends Specification<T> {
  constructor(private readonly left: Specification<T>, private readonly right: Specification<T>) {
    super();
  }
  isSatisfiedBy(candidate: T): boolean {
    return this.left.isSatisfiedBy(candidate) && this.right.isSatisfiedBy(candidate);
  }
}

class OrSpecification<T> extends Specification<T> {
  constructor(private readonly left: Specification<T>, private readonly right: Specification<T>) {
    super();
  }
  isSatisfiedBy(candidate: T): boolean {
    return this.left.isSatisfiedBy(candidate) || this.right.isSatisfiedBy(candidate);
  }
}

class NotSpecification<T> extends Specification<T> {
  constructor(private readonly inner: Specification<T>) {
    super();
  }
  isSatisfiedBy(candidate: T): boolean {
    return !this.inner.isSatisfiedBy(candidate);
  }
}
`,
      };

    case 'domain-events':
      return {
        path: joinPath(baseDir, 'patterns/domain-events.ts'),
        category: 'pattern',
        description: 'Typed Domain Event Bus (Observer / Pub-Sub) decoupling bounded contexts',
        content: `export interface DomainEvent<TPayload = unknown> {
  readonly eventId: string;
  readonly eventName: string;
  readonly occurredAt: string;
  readonly aggregateId: string;
  readonly payload: TPayload;
}

export type DomainEventHandler<TPayload = unknown> = (event: DomainEvent<TPayload>) => Promise<void> | void;

export class DomainEventBus {
  private readonly listeners = new Map<string, Set<DomainEventHandler>>();

  subscribe<TPayload>(eventName: string, handler: DomainEventHandler<TPayload>): () => void {
    const set = this.listeners.get(eventName) ?? new Set<DomainEventHandler>();
    set.add(handler as DomainEventHandler);
    this.listeners.set(eventName, set);
    return () => set.delete(handler as DomainEventHandler);
  }

  async publish<TPayload>(event: DomainEvent<TPayload>): Promise<void> {
    const handlers = this.listeners.get(event.eventName);
    if (!handlers) return;
    await Promise.all([...handlers].map((handler) => handler(event)));
  }
}
`,
      };

    case 'transactional-outbox':
      return {
        path: joinPath(baseDir, 'patterns/outbox.ts'),
        category: 'pattern',
        description: 'Transactional Outbox store & relay worker preventing dual-write failures',
        content: `export interface OutboxRecord {
  readonly id: string;
  readonly topic: string;
  readonly payload: string;
  readonly createdAt: string;
  publishedAt?: string;
  attempts: number;
}

export interface OutboxRepository {
  enqueue(record: Omit<OutboxRecord, 'attempts' | 'publishedAt'>): Promise<void>;
  fetchPending(limit: number): Promise<OutboxRecord[]>;
  markPublished(id: string): Promise<void>;
  incrementAttempt(id: string): Promise<void>;
}

export interface MessagePublisher {
  publish(topic: string, payload: string): Promise<void>;
}

export class OutboxRelayWorker {
  constructor(
    private readonly repo: OutboxRepository,
    private readonly publisher: MessagePublisher
  ) {}

  async processBatch(batchSize = 50): Promise<number> {
    const pending = await this.repo.fetchPending(batchSize);
    let delivered = 0;

    for (const record of pending) {
      try {
        await this.publisher.publish(record.topic, record.payload);
        await this.repo.markPublished(record.id);
        delivered++;
      } catch {
        await this.repo.incrementAttempt(record.id);
      }
    }
    return delivered;
  }
}
`,
      };

    case 'saga':
      return {
        path: joinPath(baseDir, 'patterns/saga.ts'),
        category: 'pattern',
        description: 'Saga Orchestrator with automatic reverse compensating transactions',
        content: `export interface SagaStep<TContext> {
  readonly name: string;
  execute(ctx: TContext): Promise<void>;
  compensate(ctx: TContext): Promise<void>;
}

export class SagaOrchestrator<TContext> {
  constructor(private readonly steps: SagaStep<TContext>[]) {}

  async run(ctx: TContext): Promise<{ status: 'completed' } | { status: 'compensated'; failedStep: string; error: unknown }> {
    const completed: SagaStep<TContext>[] = [];

    for (const step of this.steps) {
      try {
        await step.execute(ctx);
        completed.push(step);
      } catch (error) {
        for (const doneStep of completed.reverse()) {
          await doneStep.compensate(ctx);
        }
        return { status: 'compensated', failedStep: step.name, error };
      }
    }
    return { status: 'completed' };
  }
}
`,
      };

    case 'idempotency-key':
      return {
        path: joinPath(baseDir, 'patterns/idempotency.ts'),
        category: 'pattern',
        description: 'Idempotency Key guard preventing duplicate mutations on network retries',
        content: `export interface IdempotencyStore {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
}

export class IdempotencyGuard {
  constructor(private readonly store: IdempotencyStore, private readonly ttlSeconds = 86_400) {}

  async execute<T>(key: string, action: () => Promise<T>): Promise<{ replayed: boolean; result: T }> {
    const existing = await this.store.get<T>(key);
    if (existing !== null) {
      return { replayed: true, result: existing };
    }
    const result = await action();
    await this.store.set(key, result, this.ttlSeconds);
    return { replayed: false, result };
  }
}
`,
      };

    case 'circuit-breaker':
      return {
        path: joinPath(baseDir, 'patterns/circuit-breaker.ts'),
        category: 'pattern',
        description: 'Circuit Breaker & Exponential Backoff with Jitter for resilient external calls',
        content: `type BreakerState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export class CircuitBreaker {
  private state: BreakerState = 'CLOSED';
  private failures = 0;
  private nextAttemptAt = 0;

  constructor(
    private readonly failureThreshold = 5,
    private readonly resetTimeoutMs = 15_000
  ) {}

  async call<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() < this.nextAttemptAt) {
        throw new Error('CircuitBreaker is OPEN — failing fast');
      }
      this.state = 'HALF_OPEN';
    }

    try {
      const value = await operation();
      this.failures = 0;
      this.state = 'CLOSED';
      return value;
    } catch (error) {
      this.failures++;
      if (this.failures >= this.failureThreshold) {
        this.state = 'OPEN';
        this.nextAttemptAt = Date.now() + this.resetTimeoutMs;
      }
      throw error;
    }
  }
}

export async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  maxAttempts = 3,
  baseDelayMs = 200
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const jitter = Math.random() * 100;
      const delay = baseDelayMs * 2 ** attempt + jitter;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastError;
}
`,
      };

    case 'bff-gateway':
      return {
        path: joinPath(baseDir, 'patterns/bff-aggregator.ts'),
        category: 'pattern',
        description: 'Backend-for-Frontend (BFF) parallel aggregator with graceful degradation',
        content: `export interface AggregatedDashboard {
  profile: unknown;
  recentOrders: unknown[];
  degradedServices: string[];
}

export async function aggregateForClient(fetchers: {
  getProfile: () => Promise<unknown>;
  getOrders: () => Promise<unknown[]>;
}): Promise<AggregatedDashboard> {
  const degradedServices: string[] = [];

  const [profileRes, ordersRes] = await Promise.allSettled([
    fetchers.getProfile(),
    fetchers.getOrders(),
  ]);

  if (profileRes.status === 'rejected') degradedServices.push('profile-service');
  if (ordersRes.status === 'rejected') degradedServices.push('orders-service');

  return {
    profile: profileRes.status === 'fulfilled' ? profileRes.value : null,
    recentOrders: ordersRes.status === 'fulfilled' ? ordersRes.value : [],
    degradedServices,
  };
}
`,
      };

    case 'atomic-design':
      return {
        path: joinPath(baseDir, 'ui/atoms/Button.tsx'),
        category: 'pattern',
        description: 'Atomic Design primitive UI component free of business logic',
        content: `import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({ variant = 'primary', size = 'md', className = '', ...props }: ButtonProps) {
  return (
    <button
      data-variant={variant}
      data-size={size}
      className={\`wb-btn wb-btn--\${variant} wb-btn--\${size} \${className}\`.trim()}
      {...props}
    />
  );
}
`,
      };

    case 'compound-components':
      return {
        path: joinPath(baseDir, 'ui/compound/Tabs.tsx'),
        category: 'pattern',
        description: 'Compound Components pattern sharing implicit React context cleanly',
        content: `import React, { createContext, useContext, useState } from 'react';

interface TabsContextValue {
  activeTab: string;
  setActiveTab: (id: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error('Tabs.* components must be rendered inside <Tabs>');
  return ctx;
}

export function Tabs({ defaultTab, children }: { defaultTab: string; children: React.ReactNode }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  return <TabsContext.Provider value={{ activeTab, setActiveTab }}>{children}</TabsContext.Provider>;
}

Tabs.Trigger = function TabsTrigger({ id, children }: { id: string; children: React.ReactNode }) {
  const { activeTab, setActiveTab } = useTabs();
  return (
    <button role="tab" aria-selected={activeTab === id} onClick={() => setActiveTab(id)}>
      {children}
    </button>
  );
};

Tabs.Panel = function TabsPanel({ id, children }: { id: string; children: React.ReactNode }) {
  const { activeTab } = useTabs();
  return activeTab === id ? <div role="tabpanel">{children}</div> : null;
};
`,
      };

    case 'server-actions-optimistic':
      return {
        path: joinPath(baseDir, 'patterns/optimistic-mutation.ts'),
        category: 'pattern',
        description: 'Optimistic UI update helper with automatic snapshot rollback on failure',
        content: `export async function runOptimisticUpdate<TState>(params: {
  currentState: TState;
  applyOptimistic: (prev: TState) => TState;
  commit: (next: TState) => void;
  mutateRemote: () => Promise<void>;
}): Promise<{ ok: boolean; error?: unknown }> {
  const snapshot = params.currentState;
  const optimisticNext = params.applyOptimistic(snapshot);
  params.commit(optimisticNext);

  try {
    await params.mutateRemote();
    return { ok: true };
  } catch (error) {
    params.commit(snapshot);
    return { ok: false, error };
  }
}
`,
      };

    case 'state-machine':
      return {
        path: joinPath(baseDir, 'patterns/state-machine.ts'),
        category: 'pattern',
        description: 'Type-safe Finite State Machine preventing impossible workflow states',
        content: `export type TransitionTable<TState extends string, TEvent extends string> = {
  [S in TState]: Partial<Record<TEvent, TState>>;
};

export class FiniteStateMachine<TState extends string, TEvent extends string> {
  private current: TState;

  constructor(
    initialState: TState,
    private readonly transitions: TransitionTable<TState, TEvent>
  ) {
    this.current = initialState;
  }

  get state(): TState {
    return this.current;
  }

  can(event: TEvent): boolean {
    return Boolean(this.transitions[this.current]?.[event]);
  }

  transition(event: TEvent): TState {
    const next = this.transitions[this.current]?.[event];
    if (!next) {
      throw new Error(\`Invalid transition: cannot handle "\${event}" while in state "\${this.current}"\`);
    }
    this.current = next;
    return this.current;
  }
}
`,
      };

    case 'ai-provider-adapter':
      return {
        path: joinPath(baseDir, 'patterns/ai-gateway.ts'),
        category: 'pattern',
        description: 'Provider-agnostic AI Gateway interface decoupled from vendor SDKs',
        content: `export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIProviderPort {
  readonly providerName: string;
  complete(messages: AIMessage[], options?: { model?: string; temperature?: number }): Promise<string>;
}

export class AIGateway {
  constructor(private readonly providers: AIProviderPort[]) {}

  async completeWithFallback(messages: AIMessage[]): Promise<{ provider: string; content: string }> {
    let lastError: unknown;
    for (const provider of this.providers) {
      try {
        const content = await provider.complete(messages);
        return { provider: provider.providerName, content };
      } catch (error) {
        lastError = error;
      }
    }
    throw new Error(\`All AI providers failed: \${String(lastError)}\`);
  }
}
`,
      };

    case 'schema-validation':
      return {
        path: joinPath(baseDir, 'config/env.ts'),
        category: 'pattern',
        description: 'Schema-first fail-fast environment configuration validation',
        content: `import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  DATABASE_URL: z.string().min(1).optional(),
  REDIS_URL: z.string().min(1).optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(source: Record<string, string | undefined> = process.env): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(\`Invalid environment configuration: \${parsed.error.message}\`);
  }
  return parsed.data;
}
`,
      };

    default:
      return null;
  }
}

function generatePythonPatternFiles(patterns: DesignPatternId[], baseDir: string): GeneratedFile[] {
  const files: GeneratedFile[] = [];

  if (patterns.includes('result-pattern')) {
    files.push({
      path: joinPath(baseDir, 'patterns/result.py'),
      category: 'pattern',
      description: 'Python generic Result/Either pattern for explicit domain errors',
      content: `from dataclasses import dataclass
from typing import Generic, TypeVar, Union

T = TypeVar("T")
E = TypeVar("E")


@dataclass(frozen=True)
class Ok(Generic[T]):
    value: T
    ok: bool = True


@dataclass(frozen=True)
class Err(Generic[E]):
    error: E
    ok: bool = False


Result = Union[Ok[T], Err[E]]
`,
    });
  }

  if (patterns.includes('ai-provider-adapter')) {
    files.push({
      path: joinPath(baseDir, 'patterns/ai_gateway.py'),
      category: 'pattern',
      description: 'Provider-agnostic AI Protocol & Fallback Gateway for Python',
      content: `from typing import Protocol, Sequence


class AIProviderPort(Protocol):
    name: str

    async def complete(self, prompt: str, *, system: str | None = None) -> str: ...


class AIGateway:
    def __init__(self, providers: Sequence[AIProviderPort]) -> None:
        self._providers = list(providers)

    async def complete_with_fallback(self, prompt: str, *, system: str | None = None) -> tuple[str, str]:
        last_error: Exception | None = None
        for provider in self._providers:
            try:
                text = await provider.complete(prompt, system=system)
                return provider.name, text
            except Exception as exc:  # noqa: BLE001
                last_error = exc
        raise RuntimeError(f"All AI providers failed: {last_error}")
`,
    });
  }

  if (patterns.includes('circuit-breaker')) {
    files.push({
      path: joinPath(baseDir, 'patterns/circuit_breaker.py'),
      category: 'pattern',
      description: 'Python async Circuit Breaker protecting downstream integrations',
      content: `import time
from collections.abc import Awaitable, Callable
from typing import TypeVar

T = TypeVar("T")


class CircuitBreaker:
    def __init__(self, failure_threshold: int = 5, reset_timeout_s: float = 15.0) -> None:
        self.failure_threshold = failure_threshold
        self.reset_timeout_s = reset_timeout_s
        self._failures = 0
        self._open_until = 0.0

    async def call(self, fn: Callable[[], Awaitable[T]]) -> T:
        if time.monotonic() < self._open_until:
            raise RuntimeError("CircuitBreaker is OPEN")
        try:
            result = await fn()
            self._failures = 0
            return result
        except Exception:
            self._failures += 1
            if self._failures >= self.failure_threshold:
                self._open_until = time.monotonic() + self.reset_timeout_s
            raise
`,
    });
  }

  return files;
}

function generateGoPatternFiles(patterns: DesignPatternId[], baseDir: string): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  if (patterns.includes('circuit-breaker') || patterns.includes('idempotency-key')) {
    files.push({
      path: joinPath(baseDir, 'patterns/resilience.go'),
      category: 'pattern',
      description: 'Idiomatic Go Circuit Breaker & Idempotency Guard',
      content: `package patterns

import (
	"context"
	"errors"
	"sync"
	"time"
)

var ErrCircuitOpen = errors.New("circuit breaker is open")

type CircuitBreaker struct {
	mu               sync.Mutex
	failures         int
	failureThreshold int
	openUntil        time.Time
	resetTimeout     time.Duration
}

func NewCircuitBreaker(threshold int, resetTimeout time.Duration) *CircuitBreaker {
	return &CircuitBreaker{failureThreshold: threshold, resetTimeout: resetTimeout}
}

func (cb *CircuitBreaker) Call(ctx context.Context, fn func(context.Context) error) error {
	cb.mu.Lock()
	if time.Now().Before(cb.openUntil) {
		cb.mu.Unlock()
		return ErrCircuitOpen
	}
	cb.mu.Unlock()

	err := fn(ctx)
	cb.mu.Lock()
	defer cb.mu.Unlock()
	if err != nil {
		cb.failures++
		if cb.failures >= cb.failureThreshold {
			cb.openUntil = time.Now().Add(cb.resetTimeout)
		}
		return err
	}
	cb.failures = 0
	return nil
}
`,
    });
  }
  return files;
}

function generateDartPatternFiles(patterns: DesignPatternId[], baseDir: string): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  if (patterns.includes('result-pattern')) {
    files.push({
      path: joinPath(baseDir, 'patterns/result.dart'),
      category: 'pattern',
      description: 'Dart 3 sealed class Result pattern with exhaustive pattern matching',
      content: `sealed class Result<T, E> {
  const Result();
}

final class Success<T, E> extends Result<T, E> {
  const Success(this.value);
  final T value;
}

final class Failure<T, E> extends Result<T, E> {
  const Failure(this.error);
  final E error;
}
`,
    });
  }
  return files;
}

export function generatePatternFiles(
  blueprint: WorkspaceBlueprint,
  language: LanguageId,
  baseDir: string
): GeneratedFile[] {
  const files: GeneratedFile[] = [];

  if (language === 'typescript') {
    for (const pattern of blueprint.designPatterns) {
      const file = generateTsPatternFile(pattern, baseDir);
      if (file) files.push(file);
    }
  } else if (language === 'python') {
    files.push(...generatePythonPatternFiles(blueprint.designPatterns, baseDir));
  } else if (language === 'go') {
    files.push(...generateGoPatternFiles(blueprint.designPatterns, baseDir));
  } else if (language === 'dart') {
    files.push(...generateDartPatternFiles(blueprint.designPatterns, baseDir));
  }

  return files;
}
