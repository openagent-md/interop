import { describe, expect, it, vi } from 'vitest';

import { readFixture } from '../src/fixtures.js';
import { createMcpDiscoverRequest, probeA2a, probeMcp } from '../src/probe.js';

function response(value: unknown, contentType = 'application/json'): Response {
  return new Response(JSON.stringify(value), {
    status: 200,
    headers: { 'Content-Type': contentType },
  });
}

describe('read-only discovery probes', () => {
  it('fetches only the standard A2A Agent Card path', async () => {
    const fetcher = vi.fn<typeof fetch>(() =>
      Promise.resolve(response(readFixture('a2a/agent-card.json'))),
    );

    const result = await probeA2a('https://agents.openagent.md/some/path', {
      fetch: fetcher,
    });

    expect(result.ok).toBe(true);
    expect(fetcher).toHaveBeenCalledOnce();
    expect(fetcher.mock.calls[0]?.[0]).toBe(
      'https://agents.openagent.md/.well-known/agent-card.json',
    );
    expect(fetcher.mock.calls[0]?.[1]).not.toHaveProperty('method', 'POST');
  });

  it('sends modern MCP discovery metadata and routing headers', async () => {
    const fetcher = vi.fn<typeof fetch>(() =>
      Promise.resolve(response(readFixture('mcp/server-discover.response.json'))),
    );

    const result = await probeMcp('https://api.openagent.md/mcp', {
      fetch: fetcher,
      token: 'test-token',
    });

    expect(result.ok).toBe(true);
    const options = fetcher.mock.calls[0]?.[1] as RequestInit;
    expect(options.method).toBe('POST');
    expect(options.headers).toMatchObject({
      Authorization: 'Bearer test-token',
      'MCP-Protocol-Version': '2026-07-28',
      'Mcp-Method': 'server/discover',
    });
    expect(JSON.parse(options.body as string)).toEqual(createMcpDiscoverRequest());
  });

  it('accepts an MCP JSON-RPC response carried in an SSE data event', async () => {
    const payload = JSON.stringify(readFixture('mcp/server-discover.response.json'));
    const fetcher = vi.fn<typeof fetch>(() =>
      Promise.resolve(
        new Response(`event: message\ndata: ${payload}\n\n`, {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        }),
      ),
    );

    const result = await probeMcp('https://api.openagent.md/mcp', {
      fetch: fetcher,
    });

    expect(result.ok).toBe(true);
  });

  it('reports malformed responses without throwing', async () => {
    const fetcher = vi.fn<typeof fetch>(() => Promise.resolve(response({ unexpected: true })));

    const result = await probeA2a('https://agents.openagent.md', {
      fetch: fetcher,
    });

    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
