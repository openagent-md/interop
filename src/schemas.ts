import { readFileSync } from 'node:fs';

import type { ProfileSchemaName } from './types.js';

const SCHEMA_FILES: Readonly<Record<ProfileSchemaName, string>> = {
  'a2a-agent-card': 'a2a-agent-card-profile.schema.json',
  'a2a-request': 'a2a-jsonrpc-request-profile.schema.json',
  'a2a-response': 'a2a-jsonrpc-response-profile.schema.json',
  'mcp-modern-request': 'mcp-modern-request-profile.schema.json',
  'mcp-modern-response': 'mcp-modern-response-profile.schema.json',
  'mcp-legacy-initialize': 'mcp-legacy-initialize-profile.schema.json',
};

export function readProfileSchema(name: ProfileSchemaName): object {
  const path = new URL(`../schemas/${SCHEMA_FILES[name]}`, import.meta.url);
  return JSON.parse(readFileSync(path, 'utf8')) as object;
}
