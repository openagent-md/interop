#!/usr/bin/env node

import { checkFixtures } from './fixtures.js';
import { probeA2a, probeMcp } from './probe.js';

interface ProbeArguments {
  a2a?: string;
  mcp?: string;
  tokenEnv: string;
}

function usage(): string {
  return [
    'Usage:',
    '  openagent-conformance fixtures',
    '  openagent-conformance probe [--a2a BASE_URL] [--mcp ENDPOINT] [--token-env NAME]',
    '',
    'The probe is read-only. Bearer credentials are read from OPENAGENT_TOKEN by default.',
  ].join('\n');
}

function parseProbeArguments(args: string[]): ProbeArguments {
  const parsed: ProbeArguments = { tokenEnv: 'OPENAGENT_TOKEN' };

  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    const value = args[index + 1];
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`missing value for ${flag ?? 'argument'}`);
    }

    if (flag === '--a2a') {
      parsed.a2a = value;
    } else if (flag === '--mcp') {
      parsed.mcp = value;
    } else if (flag === '--token-env') {
      parsed.tokenEnv = value;
    } else {
      throw new Error(`unknown argument: ${flag ?? ''}`);
    }
    index += 1;
  }

  if (parsed.a2a === undefined && parsed.mcp === undefined) {
    throw new Error('probe requires --a2a, --mcp, or both');
  }

  return parsed;
}

function printResult(label: string, ok: boolean, errors: string[]): void {
  if (ok) {
    console.log(`PASS ${label}`);
    return;
  }

  console.error(`FAIL ${label}`);
  for (const error of errors) {
    console.error(`  ${error}`);
  }
}

async function run(): Promise<number> {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'fixtures') {
    const checks = checkFixtures();
    for (const check of checks) {
      printResult(check.file, check.result.ok, check.result.errors);
    }
    return checks.every((check) => check.result.ok) ? 0 : 1;
  }

  if (command === 'probe') {
    const parsed = parseProbeArguments(args);
    const token = process.env[parsed.tokenEnv];
    const results = [];

    if (parsed.a2a !== undefined) {
      results.push(await probeA2a(parsed.a2a, token === undefined ? {} : { token }));
    }
    if (parsed.mcp !== undefined) {
      results.push(await probeMcp(parsed.mcp, token === undefined ? {} : { token }));
    }

    for (const result of results) {
      printResult(`${result.protocol} ${result.url}`, result.ok, result.errors);
    }
    return results.every((result) => result.ok) ? 0 : 1;
  }

  console.error(usage());
  return 2;
}

try {
  process.exitCode = await run();
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : String(error));
  console.error(usage());
  process.exitCode = 2;
}
