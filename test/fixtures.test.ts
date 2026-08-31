import { describe, expect, it } from 'vitest';

import { checkFixtures, readFixture } from '../src/fixtures.js';
import {
  validateA2aAgentCard,
  validateA2aRequest,
  validateMcpModernResponse,
} from '../src/validate.js';

describe('checked-in protocol fixtures', () => {
  it('conforms to each profile schema', () => {
    const checks = checkFixtures();
    expect(checks).toHaveLength(12);
    expect(checks.filter((check) => !check.result.ok)).toEqual([]);
  });

  it('rejects an Agent Card without an A2A v1 JSON-RPC interface', () => {
    const card = readFixture('a2a/agent-card.json') as {
      supportedInterfaces: Array<Record<string, unknown>>;
    };
    card.supportedInterfaces[0] = {
      url: 'https://agents.openagent.md/a2a',
      protocolBinding: 'JSONRPC',
      protocolVersion: '0.3',
    };

    expect(validateA2aAgentCard(card).ok).toBe(false);
  });

  it('rejects legacy A2A JSON-RPC method names', () => {
    const request = readFixture('a2a/send-message.request.json') as Record<string, unknown>;
    request.method = 'message/send';

    expect(validateA2aRequest(request).ok).toBe(false);
  });

  it('rejects a modern MCP discovery response without cache metadata', () => {
    const response = readFixture('mcp/server-discover.response.json') as {
      result: Record<string, unknown>;
    };
    delete response.result.ttlMs;

    expect(validateMcpModernResponse(response).ok).toBe(false);
  });
});
