export type AIProviderKind = 'openai' | 'anthropic' | 'gemini' | 'ollama' | 'openai-compatible';

export interface AIToolParameterSchema {
  type: 'object';
  properties: Record<string, unknown>;
  required?: string[];
}

export interface AIToolDefinition {
  name: string;
  description: string;
  inputSchema: AIToolParameterSchema;
}

export interface AIToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface AIMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string;
  toolName?: string;
  toolCalls?: AIToolCall[];
}

export interface AIChatRequest {
  messages: AIMessage[];
  tools?: AIToolDefinition[];
  temperature?: number;
  maxTokens?: number;
}

export interface AIChatResponse {
  provider: string;
  model: string;
  content: string;
  toolCalls: AIToolCall[];
  raw?: unknown;
}

export interface AIProviderAdapter {
  readonly kind: AIProviderKind;
  readonly model: string;
  chat(request: AIChatRequest): Promise<AIChatResponse>;
}

export interface AIProviderConfig {
  provider: AIProviderKind;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
  headers?: Record<string, string>;
  fetchFn?: typeof fetch;
}
