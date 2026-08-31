import { Ajv2020, type ErrorObject, type ValidateFunction } from 'ajv/dist/2020.js';

import { readProfileSchema } from './schemas.js';
import type { ProfileSchemaName, ValidationResult } from './types.js';

const ajv = new Ajv2020({ allErrors: true, strict: true });
ajv.addFormat('uri', {
  type: 'string',
  validate: (value: string): boolean => {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  },
});
ajv.addFormat(
  'date-time',
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/u,
);

const validators = new Map<ProfileSchemaName, ValidateFunction>();

function getValidator(name: ProfileSchemaName): ValidateFunction {
  const existing = validators.get(name);
  if (existing !== undefined) {
    return existing;
  }

  const validator = ajv.compile(readProfileSchema(name));
  validators.set(name, validator);
  return validator;
}

function formatError(error: ErrorObject): string {
  const path = error.instancePath === '' ? '/' : error.instancePath;
  return `${path} ${error.message ?? 'is invalid'}`;
}

export function validate(name: ProfileSchemaName, value: unknown): ValidationResult {
  const validator = getValidator(name);
  const ok = validator(value);

  return {
    ok,
    errors: ok ? [] : (validator.errors ?? []).map(formatError),
  };
}

export const validateA2aAgentCard = (value: unknown): ValidationResult =>
  validate('a2a-agent-card', value);

export const validateA2aRequest = (value: unknown): ValidationResult =>
  validate('a2a-request', value);

export const validateA2aResponse = (value: unknown): ValidationResult =>
  validate('a2a-response', value);

export const validateMcpModernRequest = (value: unknown): ValidationResult =>
  validate('mcp-modern-request', value);

export const validateMcpModernResponse = (value: unknown): ValidationResult =>
  validate('mcp-modern-response', value);

export const validateMcpLegacyInitialize = (value: unknown): ValidationResult =>
  validate('mcp-legacy-initialize', value);
