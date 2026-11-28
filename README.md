# Shadcn React Starter

Production-ready React admin dashboard template aligned with a NestJS OpenAPI backend contract, built with React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Router/Query/Table, Zustand, React Hook Form + Zod, Recharts, i18next, and MSW.

## Features

- **Contract-First API Client:** OpenAPI types generated from `contract/openapi.json` via `openapi-typescript`, typed `openapi-fetch` client with cookie auth, CSRF double-submit + `419` auto-retry, and structured `ApiError` handling.
- **Session & RBAC Guards:** In-memory Zustand auth store (`GET /auth/me` bootstrap), TanStack Router `beforeLoad` route & permission guards, dynamic sidebar navigation and breadcrumbs derived from the backend menu tree.
- **Standalone Development via MSW:** Optional Mock Service Worker (`VITE_USE_MOCK=true`) covering auth, dashboard summary, products, users, roles, permissions, role-permissions, user-access, and menu tree endpoints.
- **Domain Modules:** Dashboard analytics (`recharts`), Products CRUD, My Profile & Password change, Users (list, create, detail, edit), Roles, Permissions, Role Permissions assignment, User Access (roles & direct permissions), and drag-and-drop Menu Management.
- **Enterprise DataTable:** Server/client pagination, multi-column operator filters, column sorting, drag-reorder, column resize/autosize, column pinning, row selection, bulk actions, and URL query sync.
- **Internationalization & Formatting:** Indonesian (`id`, default) and English (`en`) translations across 7 typed namespaces, plus `id-ID` / `Asia/Jakarta` / `IDR` formatters.
- **Theming & Shell:** Light/dark/system mode, 8 preset color themes, border radius controls, and 3 sidebar navigation modes (`hover`, `collapsible`, `vercel`).
- **Dual Testing Setup:** Vitest unit suite (`happy-dom`) and real headless Chromium component/integration suite (`playwright`).

## Getting Started

1. **Install dependencies:**

   ```bash
   pnpm install
   ```

2. **Configure environment:**

   ```bash
   cp .env.example .env
   ```

   Set `VITE_USE_MOCK=true` to run completely standalone with MSW, or `false` to point Vite/API requests at your backend server (`VITE_SERVER_API_URL`, `VITE_SERVER_API_PREFIX`).

3. **Install Playwright Chromium (once for browser tests):**

   ```bash
   pnpm test:browser:install
   ```

4. **Start the development server:**

   ```bash
   pnpm dev
   ```

## Scripts

| Command              | Description                                                   |
| -------------------- | ------------------------------------------------------------- |
| `pnpm dev`           | Run Vite dev server                                           |
| `pnpm build`         | Run `tsc -b` and Vite production build                        |
| `pnpm lint`          | Run ESLint (React Compiler rules enabled)                     |
| `pnpm format`        | Format all project files with Prettier                        |
| `pnpm format:check`  | Verify Prettier formatting                                    |
| `pnpm knip`          | Check for unused files, exports, and dependencies             |
| `pnpm api:generate`  | Regenerate `src/api/schema.d.ts` from `contract/openapi.json` |
| `pnpm api:check`     | Verify generated OpenAPI types match `contract/openapi.json`  |
| `pnpm test`          | Run both Vitest unit and browser test suites                  |
| `pnpm test:coverage` | Run Vitest suites with V8 coverage                            |
