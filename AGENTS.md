# AGENTS.md — Workspace Engineering Guidelines

This repository is a contract-first React admin starter built with Vite, TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Router, TanStack Query, TanStack Table, Zustand, React Hook Form + Zod, i18next, and MSW.

## Package Manager & Commands

Use `pnpm` exclusively.

| Command                             | Purpose                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------ |
| `pnpm dev`                          | Start Vite dev server                                                    |
| `pnpm build`                        | Type-check (`tsc -b`) and build production bundle                        |
| `pnpm build:verify`                 | Build production bundle and verify `dist/` has zero MSW references       |
| `pnpm verify:prod`                  | Verify `dist/` has zero MSW references                                   |
| `pnpm verify:prod:env`              | Verify `dist/` has no `localhost` or mock API config (production builds) |
| `pnpm lint`                         | Run ESLint across the repository                                         |
| `pnpm format` / `pnpm format:check` | Format or verify Prettier formatting (LF line endings)                   |
| `pnpm knip`                         | Detect unused files, dependencies, and exports                           |
| `pnpm api:generate`                 | Regenerate `src/api/schema.d.ts` from `contract/openapi.json`            |
| `pnpm api:check`                    | Regenerate types and fail if `src/api/schema.d.ts` has uncommitted drift |
| `pnpm test`                         | Run Vitest unit (`happy-dom`) + browser (`playwright` Chromium) suites   |
| `pnpm test:unit`                    | Run unit suite only                                                      |
| `pnpm test:browser:run`             | Run browser suite headless                                               |
| `pnpm test:coverage`                | Run Vitest with V8 coverage                                              |
| `pnpm check`                        | Fast gate: lint, format check, knip, API contract check, and unit tests  |
| `pnpm verify`                       | Full gate (`pre-push`): `check` + all tests + `build:verify`             |

Note: If you add, rename, move, or remove route files in `src/routes/**`, run `pnpm exec vite build` (or `pnpm build`) before running standalone `tsc -b` so `@tanstack/router-plugin` regenerates `src/routeTree.gen.ts`.

## Architecture & Conventions

1. **Contract-First HTTP (`src/api/`, `contract/openapi.json`):**
   - Backend OpenAPI specification lives at `contract/openapi.json` (`nestjs-starter`).
   - Do not hand-edit `src/api/schema.d.ts`; regenerate with `pnpm api:generate`.
   - Components must import domain aliases from `src/types/api.ts` and call service functions under `src/api/services/` — never call `openapi-fetch` or `fetch` directly inside UI modules.
   - `src/api/client.ts` injects credentials, attaches double-submit CSRF headers (`X-CSRF-Token`) on unsafe methods, retries once on `403` or `419` `CSRF_INVALID`, and notifies the auth store on unauthenticated `401`.

2. **Authentication & RBAC (`src/stores/auth-store.ts`, `src/lib/route-guards.ts`):**
   - User, permissions, and navigation menu tree are held strictly **in memory** inside `useAuthStore` — NEVER persist auth payloads to `localStorage`/`sessionStorage`/`cookies`.
   - Protected routes under `src/routes/_authenticated/route.tsx` run `requireAuth(location.href)` in `beforeLoad`, and feature routes enforce `requirePermission(...)`.
   - Guest route `/auth/sign-in` (`src/routes/(auth)/auth/sign-in.tsx`) runs `redirectIfAuthenticated(...)` in `beforeLoad`.
   - Dynamic sidebar menus (`menus` from `GET /auth/me`) are transformed through `src/lib/menu-tree.ts`.

3. **Mock Server (`src/mocks/`):**
   - Controlled by `VITE_USE_MOCK` (validated in `src/validators/env.validator.ts` via `src/utils/env.ts`).
   - Mock Service Worker (`public/mockServiceWorker.js`) only starts in development when `VITE_USE_MOCK=true`; the production build removes the worker file and rejects mock mode.

4. **i18n & Locale Formatting (`src/plugins/i18n/`, `src/lib/formatters/`):**
   - `en` (default) and `id` are supported across 7 namespaces: `common`, `auth`, `errors`, `table`, `dashboard`, `products`, `settings`.
   - All translation keys are strongly typed in `src/types/i18next.d.ts` and key parity between `id` and `en` is enforced by `src/plugins/i18n/__tests__/i18n.test.ts`.
   - Do not hardcode user-facing copy in JSX, columns, validators, or error messages.
   - Use `src/lib/formatters` (`id-ID`, `Asia/Jakarta`, `IDR`) for dates, numbers, percentages, and currency.

5. **Layout, Theme & UI (`src/stores/theme-store.ts`, `src/stores/sidebar-config-store.ts`):**
   - Standard LTR layout (`left-*` / `right-*`, no RTL direction providers).
   - Theme presets (`src/constants/themes.ts` + `src/styles/themes.css`), radius, color mode (`light`/`dark`/`system`), and sidebar config (`hover`/`collapsible`/`stacked`, variants) persist in dedicated Zustand stores.

6. **Forms & Server Tables (`src/validators/`, `src/components/data-table/`, `src/hooks/use-server-data-table.ts`):**
   - Pair React Hook Form + `@hookform/resolvers/zod` with form-specific schemas (`create*FormSchema(t)`) and payload normalizers (`to*Payload(values, t)`).
   - Server mutations go through `useMutation` (see `useResourceMutations` and feature mutation hooks); success toasts/cache invalidation belong there, while forms map `422` errors locally.
   - Map backend `422` validation errors with `applyFormApiError(error, form)` and focus invalid controls via `focusFirstInvalidField`. Use RHF `form.setError('root', ...)` rather than `setState` inside `useEffect` (React Compiler compliance).
   - Paginated resource tables use `useServerDataTable` + URL-synced search schemas (`dataTableSearchSchema`) + `DataTable`.

7. **Project Skills (`.agents/skills/`):**
   - Conventional Commits workflow and project commit scopes are documented in [`.agents/skills/conventional-commit/SKILL.md`](.agents/skills/conventional-commit/SKILL.md).
