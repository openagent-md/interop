import { readFileSync } from 'node:fs';

import type { ProfileSchemaName, ValidationResult } from './types.js';
import { validate } from './validate.js';

export interface FixtureCheck {
  file: string;
  schema: ProfileSchemaName;
  result: ValidationResult;
}

const FIXTURES: ReadonlyArray<readonly [string, ProfileSchemaName]> = [
  ['a2a/agent-card.json', 'a2a-agent-card'],
  ['a2a/send-message.request.json', 'a2a-request'],
  ['a2a/send-message.response.json', 'a2a-response'],
  ['a2a/get-task.request.json', 'a2a-request'],
  ['a2a/get-task.response.json', 'a2a-response'],
  ['a2a/cancel-task.request.json', 'a2a-request'],
  ['mcp/server-discover.request.json', 'mcp-modern-request'],
  ['mcp/server-discover.response.json', 'mcp-modern-response'],
  ['mcp/tools-list.request.json', 'mcp-modern-request'],
  ['mcp/tools-list.response.json', 'mcp-modern-response'],
  ['mcp/initialize-legacy.request.json', 'mcp-legacy-initialize'],
  ['mcp/initialize-legacy.response.json', 'mcp-legacy-initialize'],
];

export function readFixture(relativePath: string): unknown {
  const path = new URL(`../fixtures/${relativePath}`, import.meta.url);
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

export function checkFixtures(): FixtureCheck[] {
  return FIXTURES.map(([file, schema]) => ({
    file,
    schema,
    result: validate(schema, readFixture(file)),
  }));
}
