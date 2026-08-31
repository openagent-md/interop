export type ProfileSchemaName =
  | 'a2a-agent-card'
  | 'a2a-request'
  | 'a2a-response'
  | 'mcp-modern-request'
  | 'mcp-modern-response'
  | 'mcp-legacy-initialize';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

export interface ProbeResult extends ValidationResult {
  protocol: 'A2A' | 'MCP';
  url: string;
  status: number;
}

export interface ProbeOptions {
  token?: string;
  fetch?: typeof fetch;
  maxResponseBytes?: number;
}
