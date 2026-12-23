# Contract Snapshot

This folder contains the pinned OpenAPI contract copied from the backend repository. It is the
only bridge between the frontend and the backend; no backend source code or type is imported here.

| Field                        | Value                                      |
| ---------------------------- | ------------------------------------------ |
| Source                       | `../nestjs-starter/contract/openapi.json`  |
| OpenAPI version              | `3.1.0`                                    |
| API version (`info.version`) | `1.0.0`                                    |
| API base path                | `/api`                                     |

## Regenerating types

```bash
pnpm api:generate
```

The command writes `src/api/schema.d.ts`. Do not edit that file manually.

## Drift check

```bash
pnpm api:check
```

`api:check` regenerates the types and fails when the committed generated file differs from the
contract. When the backend contract changes, copy the new `openapi.json`, update this README, and
regenerate the types in the same change.
