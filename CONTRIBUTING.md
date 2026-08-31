# Contributing

OpenAgent Interoperability is standards-first. Contributions should improve compatibility with A2A or MCP without creating an OpenAgent-only wire protocol.

## Before opening a change

1. Check the current [A2A](https://a2a-protocol.org/latest/specification/) and [MCP](https://modelcontextprotocol.io/specification/latest) specifications.
2. Open an issue for a material profile change and identify the exact normative source.
3. Keep fixtures free of secrets, private endpoints, customer data, model prompts, and implementation-specific metadata.
4. Make capability claims testable. A profile must not advertise streaming, push, files, native A2A, or another feature that its fixture and conformance checks do not exercise.

## Development

```bash
npm ci
npm run check
```

Changes to a schema must include a passing fixture and at least one failing test. Changes to a probe must remain read-only by default.

## Compatibility policy

- Prefer protocol-defined fields and operations.
- Put optional behavior behind the protocol's extension mechanisms.
- Do not use product or model names as routing semantics.
- Preserve unknown fields when building adapters where the underlying SDK permits it.
- Treat identity, tenancy, authentication, and authorization as application concerns expressed through standard security mechanisms, not custom transport methods.

By contributing, you agree that your contribution is licensed under Apache License 2.0.
