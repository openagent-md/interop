import type { ProbeOptions, ProbeResult, ValidationResult } from './types.js';
import { validateA2aAgentCard, validateMcpModernResponse } from './validate.js';

const DEFAULT_MAX_RESPONSE_BYTES = 1_000_000;

function authorizationHeaders(token: string | undefined): Record<string, string> {
  return token === undefined ? {} : { Authorization: `Bearer ${token}` };
}

function mergeTransportFailure(
  protocol: ProbeResult['protocol'],
  url: string,
  status: number,
  message: string,
): ProbeResult {
  return { protocol, url, status, ok: false, errors: [message] };
}

function parseEventStream(text: string): unknown {
  for (const block of text.split(/\r?\n\r?\n/u)) {
    const data = block
      .split(/\r?\n/u)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart())
      .join('\n');

    if (data !== '') {
      return JSON.parse(data) as unknown;
    }
  }

  throw new Error('the response did not contain an SSE data event');
}

async function readProtocolJson(response: Response, maxResponseBytes: number): Promise<unknown> {
  const text = await response.text();
  if (Buffer.byteLength(text, 'utf8') > maxResponseBytes) {
    throw new Error(`response exceeded ${maxResponseBytes} bytes`);
  }

  const contentType = response.headers.get('content-type') ?? '';
  return contentType.includes('text/event-stream')
    ? parseEventStream(text)
    : (JSON.parse(text) as unknown);
}

function resultFromValidation(
  protocol: ProbeResult['protocol'],
  url: string,
  status: number,
  result: ValidationResult,
): ProbeResult {
  return { protocol, url, status, ...result };
}

export async function probeA2a(
  baseUrl: string,
  options: ProbeOptions = {},
): Promise<ProbeResult> {
  const url = new URL('/.well-known/agent-card.json', baseUrl).toString();
  const fetcher = options.fetch ?? fetch;
  const maxResponseBytes = options.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES;

  try {
    const response = await fetcher(url, {
      headers: {
        Accept: 'application/json, application/a2a+json',
        ...authorizationHeaders(options.token),
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return mergeTransportFailure('A2A', url, response.status, `HTTP ${response.status}`);
    }

    const value = await readProtocolJson(response, maxResponseBytes);
    return resultFromValidation('A2A', url, response.status, validateA2aAgentCard(value));
  } catch (error: unknown) {
    return mergeTransportFailure(
      'A2A',
      url,
      0,
      error instanceof Error ? error.message : String(error),
    );
  }
}

export function createMcpDiscoverRequest(): object {
  return {
    jsonrpc: '2.0',
    id: 'openagent-discover-1',
    method: 'server/discover',
    params: {
      _meta: {
        'io.modelcontextprotocol/protocolVersion': '2026-07-28',
        'io.modelcontextprotocol/clientInfo': {
          name: 'openagent-conformance',
          version: '0.1.0',
        },
        'io.modelcontextprotocol/clientCapabilities': {},
      },
    },
  };
}

export async function probeMcp(
  endpoint: string,
  options: ProbeOptions = {},
): Promise<ProbeResult> {
  const url = new URL(endpoint).toString();
  const fetcher = options.fetch ?? fetch;
  const maxResponseBytes = options.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES;

  try {
    const response = await fetcher(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json, text/event-stream',
        'Content-Type': 'application/json',
        'MCP-Protocol-Version': '2026-07-28',
        'Mcp-Method': 'server/discover',
        ...authorizationHeaders(options.token),
      },
      body: JSON.stringify(createMcpDiscoverRequest()),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return mergeTransportFailure('MCP', url, response.status, `HTTP ${response.status}`);
    }

    const value = await readProtocolJson(response, maxResponseBytes);
    return resultFromValidation('MCP', url, response.status, validateMcpModernResponse(value));
  } catch (error: unknown) {
    return mergeTransportFailure(
      'MCP',
      url,
      0,
      error instanceof Error ? error.message : String(error),
    );
  }
}
