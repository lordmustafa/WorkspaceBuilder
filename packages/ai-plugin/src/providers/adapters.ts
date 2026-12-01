import type {
  AIChatRequest,
  AIChatResponse,
  AIProviderAdapter,
  AIProviderConfig,
  AIProviderKind,
  AIToolCall,
  AIToolDefinition,
} from './types.js';

function safeJsonParse(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return {};
}

export function toOpenAITools(tools: AIToolDefinition[]) {
  return tools.map((t) => ({
    type: 'function' as const,
    function: {
      name: t.name,
      description: t.description,
      parameters: t.inputSchema,
    },
  }));
}

export function toAnthropicTools(tools: AIToolDefinition[]) {
  return tools.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: t.inputSchema,
  }));
}

export function toGeminiTools(tools: AIToolDefinition[]) {
  return [
    {
      functionDeclarations: tools.map((t) => ({
        name: t.name,
        description: t.description,
        parameters: t.inputSchema,
      })),
    },
  ];
}

/**
 * Adapter for OpenAI AND any OpenAI-compatible API (OpenRouter, Groq, DeepSeek, Together, vLLM, LM Studio, Azure).
 */
export class OpenAIProviderAdapter implements AIProviderAdapter {
  readonly kind: AIProviderKind;
  readonly model: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly headers: Record<string, string>;
  private readonly fetchFn: typeof fetch;

  constructor(config: Omit<AIProviderConfig, 'provider'> & { kind?: AIProviderKind }) {
    this.kind = config.kind ?? 'openai';
    this.model = config.model ?? 'gpt-4o-mini';
    this.apiKey = config.apiKey ?? process.env.OPENAI_API_KEY ?? process.env.AI_API_KEY ?? '';
    this.baseUrl = (config.baseUrl ?? process.env.AI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/+$/, '');
    this.headers = config.headers ?? {};
    this.fetchFn = config.fetchFn ?? fetch;
  }

  async chat(request: AIChatRequest): Promise<AIChatResponse> {
    const messages = request.messages.map((m) => {
      if (m.role === 'tool') {
        return { role: 'tool', tool_call_id: m.toolCallId ?? 'call_0', content: m.content };
      }
      if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length > 0) {
        return {
          role: 'assistant',
          content: m.content || null,
          tool_calls: m.toolCalls.map((tc) => ({
            id: tc.id,
            type: 'function',
            function: { name: tc.name, arguments: JSON.stringify(tc.arguments) },
          })),
        };
      }
      return { role: m.role, content: m.content };
    });

    const body: Record<string, unknown> = {
      model: this.model,
      messages,
      temperature: request.temperature ?? 0.2,
    };
    if (request.maxTokens) body.max_tokens = request.maxTokens;
    if (request.tools && request.tools.length > 0) {
      body.tools = toOpenAITools(request.tools);
    }

    const res = await this.fetchFn(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
        ...this.headers,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`[${this.kind}] HTTP ${res.status}: ${await res.text()}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{
        message?: {
          content?: string | null;
          tool_calls?: Array<{ id?: string; function?: { name?: string; arguments?: string } }>;
        };
      }>;
    };

    const msg = data.choices?.[0]?.message;
    const toolCalls: AIToolCall[] = (msg?.tool_calls ?? []).map((tc, idx) => ({
      id: tc.id ?? `call_${idx}`,
      name: tc.function?.name ?? '',
      arguments: safeJsonParse(tc.function?.arguments),
    }));

    return {
      provider: this.kind,
      model: this.model,
      content: msg?.content ?? '',
      toolCalls,
      raw: data,
    };
  }
}

/**
 * Adapter for Anthropic Claude Messages API.
 */
export class AnthropicProviderAdapter implements AIProviderAdapter {
  readonly kind: AIProviderKind = 'anthropic';
  readonly model: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(config: Omit<AIProviderConfig, 'provider'>) {
    this.model = config.model ?? 'claude-sonnet-4-20250514';
    this.apiKey = config.apiKey ?? process.env.ANTHROPIC_API_KEY ?? process.env.AI_API_KEY ?? '';
    this.baseUrl = (config.baseUrl ?? 'https://api.anthropic.com/v1').replace(/\/+$/, '');
    this.fetchFn = config.fetchFn ?? fetch;
  }

  async chat(request: AIChatRequest): Promise<AIChatResponse> {
    const systemText = request.messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n');

    const messages = request.messages
      .filter((m) => m.role !== 'system')
      .map((m) => {
        if (m.role === 'tool') {
          return {
            role: 'user',
            content: [{ type: 'tool_result', tool_use_id: m.toolCallId ?? 'tool_0', content: m.content }],
          };
        }
        if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length > 0) {
          const blocks: unknown[] = [];
          if (m.content) blocks.push({ type: 'text', text: m.content });
          for (const tc of m.toolCalls) {
            blocks.push({ type: 'tool_use', id: tc.id, name: tc.name, input: tc.arguments });
          }
          return { role: 'assistant', content: blocks };
        }
        return { role: m.role, content: m.content };
      });

    const body: Record<string, unknown> = {
      model: this.model,
      max_tokens: request.maxTokens ?? 4096,
      temperature: request.temperature ?? 0.2,
      messages,
    };
    if (systemText) body.system = systemText;
    if (request.tools && request.tools.length > 0) {
      body.tools = toAnthropicTools(request.tools);
    }

    const res = await this.fetchFn(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`[anthropic] HTTP ${res.status}: ${await res.text()}`);
    }

    const data = (await res.json()) as {
      content?: Array<
        | { type: 'text'; text: string }
        | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
      >;
    };

    const textParts: string[] = [];
    const toolCalls: AIToolCall[] = [];
    for (const block of data.content ?? []) {
      if (block.type === 'text') textParts.push(block.text);
      if (block.type === 'tool_use') {
        toolCalls.push({ id: block.id, name: block.name, arguments: safeJsonParse(block.input) });
      }
    }

    return {
      provider: this.kind,
      model: this.model,
      content: textParts.join('\n'),
      toolCalls,
      raw: data,
    };
  }
}

/**
 * Adapter for Google Gemini REST API (`generateContent` with native function calling).
 */
export class GeminiProviderAdapter implements AIProviderAdapter {
  readonly kind: AIProviderKind = 'gemini';
  readonly model: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(config: Omit<AIProviderConfig, 'provider'>) {
    this.model = config.model ?? 'gemini-2.5-flash';
    this.apiKey = config.apiKey ?? process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY ?? process.env.AI_API_KEY ?? '';
    this.baseUrl = (config.baseUrl ?? 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');
    this.fetchFn = config.fetchFn ?? fetch;
  }

  async chat(request: AIChatRequest): Promise<AIChatResponse> {
    const systemText = request.messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n');

    const contents = request.messages
      .filter((m) => m.role !== 'system')
      .map((m) => {
        if (m.role === 'tool') {
          return {
            role: 'user',
            parts: [
              {
                functionResponse: {
                  name: m.toolName ?? 'workspace_tool',
                  response: { result: safeJsonParse(m.content) },
                },
              },
            ],
          };
        }
        if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length > 0) {
          const parts: unknown[] = [];
          if (m.content) parts.push({ text: m.content });
          for (const tc of m.toolCalls) {
            parts.push({ functionCall: { name: tc.name, args: tc.arguments } });
          }
          return { role: 'model', parts };
        }
        return {
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        };
      });

    const body: Record<string, unknown> = {
      contents,
      generationConfig: {
        temperature: request.temperature ?? 0.2,
        ...(request.maxTokens ? { maxOutputTokens: request.maxTokens } : {}),
      },
    };
    if (systemText) {
      body.systemInstruction = { parts: [{ text: systemText }] };
    }
    if (request.tools && request.tools.length > 0) {
      body.tools = toGeminiTools(request.tools);
    }

    const url = `${this.baseUrl}/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
    const res = await this.fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`[gemini] HTTP ${res.status}: ${await res.text()}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            text?: string;
            functionCall?: { name: string; args?: Record<string, unknown> };
          }>;
        };
      }>;
    };

    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const textParts: string[] = [];
    const toolCalls: AIToolCall[] = [];
    parts.forEach((part, idx) => {
      if (part.text) textParts.push(part.text);
      if (part.functionCall) {
        toolCalls.push({
          id: `gemini_call_${idx}`,
          name: part.functionCall.name,
          arguments: safeJsonParse(part.functionCall.args),
        });
      }
    });

    return {
      provider: this.kind,
      model: this.model,
      content: textParts.join('\n'),
      toolCalls,
      raw: data,
    };
  }
}

/**
 * Adapter for local / self-hosted Ollama models (100% private & offline-capable).
 */
export class OllamaProviderAdapter implements AIProviderAdapter {
  readonly kind: AIProviderKind = 'ollama';
  readonly model: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(config: Omit<AIProviderConfig, 'provider'>) {
    this.model = config.model ?? 'qwen2.5-coder:7b';
    this.baseUrl = (config.baseUrl ?? process.env.OLLAMA_HOST ?? 'http://127.0.0.1:11434').replace(/\/+$/, '');
    this.fetchFn = config.fetchFn ?? fetch;
  }

  async chat(request: AIChatRequest): Promise<AIChatResponse> {
    const messages = request.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const body: Record<string, unknown> = {
      model: this.model,
      messages,
      stream: false,
      options: { temperature: request.temperature ?? 0.2 },
    };
    if (request.tools && request.tools.length > 0) {
      body.tools = toOpenAITools(request.tools);
    }

    const res = await this.fetchFn(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`[ollama] HTTP ${res.status}: ${await res.text()}`);
    }

    const data = (await res.json()) as {
      message?: {
        content?: string;
        tool_calls?: Array<{ function?: { name?: string; arguments?: Record<string, unknown> } }>;
      };
    };

    const toolCalls: AIToolCall[] = (data.message?.tool_calls ?? []).map((tc, idx) => ({
      id: `ollama_call_${idx}`,
      name: tc.function?.name ?? '',
      arguments: safeJsonParse(tc.function?.arguments),
    }));

    return {
      provider: this.kind,
      model: this.model,
      content: data.message?.content ?? '',
      toolCalls,
      raw: data,
    };
  }
}

/**
 * Resilient failover provider that tries providers in priority order (e.g., Gemini -> OpenAI -> local Ollama).
 */
export class FallbackAIProvider implements AIProviderAdapter {
  readonly kind: AIProviderKind;
  readonly model: string;

  constructor(private readonly adapters: AIProviderAdapter[]) {
    if (adapters.length === 0) {
      throw new Error('FallbackAIProvider requires at least one adapter');
    }
    this.kind = adapters[0].kind;
    this.model = adapters.map((a) => `${a.kind}:${a.model}`).join(' -> ');
  }

  async chat(request: AIChatRequest): Promise<AIChatResponse> {
    const errors: string[] = [];
    for (const adapter of this.adapters) {
      try {
        return await adapter.chat(request);
      } catch (err) {
        errors.push(`${adapter.kind}(${adapter.model}): ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    throw new Error(`All configured AI providers failed:\n${errors.join('\n')}`);
  }
}

export function createAIProvider(config: AIProviderConfig): AIProviderAdapter {
  switch (config.provider) {
    case 'openai':
    case 'openai-compatible':
      return new OpenAIProviderAdapter({ ...config, kind: config.provider });
    case 'anthropic':
      return new AnthropicProviderAdapter(config);
    case 'gemini':
      return new GeminiProviderAdapter(config);
    case 'ollama':
      return new OllamaProviderAdapter(config);
    default:
      throw new Error(`Unsupported AI provider: ${String(config.provider)}`);
  }
}
