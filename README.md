<div align="center">
  <img src="./public/images/favicon.svg" alt="Shadcn React Starter Logo" width="100" />
  <h1>Shadcn React Starter</h1>
  <p><i>Admin frontend starter built with React 19, Vite, TypeScript, shadcn/ui, and Tailwind CSS — powered by a contract-first OpenAPI client.</i></p>

  <!-- Badges -->
  <p>
    <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=18181B" alt="React" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/shadcn%2Fui-18181B?style=for-the-badge&logo=shadcnui&logoColor=white" alt="shadcn/ui" />
    <img src="https://img.shields.io/badge/Zustand-443E38?style=for-the-badge&logo=react&logoColor=white" alt="Zustand" />
    <img src="https://img.shields.io/badge/TanStack_Query-FF4154?style=for-the-badge&logo=reactquery&logoColor=white" alt="TanStack Query" />
    <img src="https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
  </p>
</div>

---

## Overview

Shadcn React Starter is a frontend foundation for building admin applications with React 19 and TypeScript.
It combines shadcn/ui components, reusable data tables, form validation, permission-aware navigation, and a contract-first API client into a single starting point.
The goal is simple: spend less time setting up common admin functionality and more time building the application itself.

## What's included

- **Authentication** — Cookie-based sessions (`GET /auth/me` bootstrap), CSRF protection with a single `403/419 CSRF_INVALID` auto-retry, and single-flight token refresh.
- **Access control** — Permission-aware TanStack Router `beforeLoad` guards, navigation, and UI actions.
- **Navigation** — Dynamic menu trees with nested navigation and drag-and-drop menu management.
- **Data tables** — Server/client pagination, multi-column filtering, sorting, column visibility, pinning, resizing, drag-reorder, bulk actions, and URL query sync.
- **Forms** — React Hook Form and Zod integration with server-side `422` validation errors and invalid-field focus.
- **CRUD modules** — Dashboard analytics, products, profile & password management, users (`list`, `create`, `detail`, `edit`), roles, permissions, role permissions, user access, and menus.
- **UI customization** — Light, dark, and system themes, preset colors, border radius controls, and sidebar layouts (`hover`, `collapsible`, `stacked`).
- **Command menu** — Keyboard-accessible navigation with `Ctrl/⌘ + K`.
- **Localization** — English and Indonesian translations across 7 typed i18next namespaces. The UI locale defaults to English; Indonesian remains selectable.
- **Formatting** — Formatting is intentionally Indonesian regardless of UI language: `id-ID`, `Asia/Jakarta`, and IDR currency.
- **API integration** — TypeScript API types generated from an OpenAPI contract.
- **Mock API** — MSW support for standalone frontend development without a running backend.

## Tech stack

| Area            | Technology                                    |
| --------------- | --------------------------------------------- |
| Framework       | React 19, TypeScript                          |
| Build           | Vite 8, TanStack Router                       |
| Components      | shadcn/ui, Radix UI, Lucide                   |
| Styling         | Tailwind CSS 4                                |
| State           | Zustand                                       |
| Server state    | TanStack React Query                          |
| Tables          | TanStack React Table                          |
| Forms           | React Hook Form, Zod                          |
| Charts          | Recharts                                      |
| Localization    | i18next, react-i18next                        |
| API client      | openapi-fetch, openapi-typescript             |
| Testing         | Vitest, Playwright (Chromium), happy-dom, MSW |
| Package manager | pnpm                                          |

## Getting started

### Prerequisites

- Node.js `>= 26`
- pnpm `>= 12`
- A backend implementing the OpenAPI contract, or mock mode enabled

### Installation

```bash
git clone https://github.com/alimurrofid/shadcn-react-starter.git
cd shadcn-react-starter

pnpm install
cp .env.example .env

# Required once for Vitest Chromium browser tests
pnpm test:browser:install

pnpm dev
```

The development server runs at [http://localhost:5173](http://localhost:5173).

### Configuration

Update `.env` to point to your backend:

```env
VITE_SERVER_API_URL=http://localhost:3000
VITE_SERVER_API_PREFIX=/api
VITE_SERVER_API_TIMEOUT=5000
VITE_USE_MOCK=false
```

To work without a backend, enable MSW:

```env
VITE_USE_MOCK=true
```

## Development

| Command                 | Description                                                              |
| ----------------------- | ------------------------------------------------------------------------ |
| `pnpm dev`              | Start development server                                                 |
| `pnpm build`            | Type-check (`tsc -b`) and build for production                           |
| `pnpm build:verify`     | Build production bundle and verify `dist/` has zero MSW references       |
| `pnpm verify:prod`      | Verify `dist/` has zero MSW references                                   |
| `pnpm verify:prod:env`  | Verify `dist/` has no `localhost` or mock API config (production builds) |
| `pnpm preview`          | Preview production build                                                 |
| `pnpm lint`             | Run ESLint                                                               |
| `pnpm lint:fix`         | Fix ESLint issues                                                        |
| `pnpm format`           | Format all project files with Prettier                                   |
| `pnpm format:check`     | Verify Prettier formatting                                               |
| `pnpm knip`             | Check for unused files, exports, and dependencies                        |
| `pnpm test`             | Run unit and headless Chromium browser tests once                        |
| `pnpm test:unit`        | Run unit tests (`happy-dom`)                                             |
| `pnpm test:browser:run` | Run headless Chromium browser tests                                      |
| `pnpm test:watch`       | Run tests in watch mode                                                  |
| `pnpm test:coverage`    | Run tests with V8 coverage                                               |
| `pnpm api:generate`     | Generate API types from `contract/openapi.json`                          |
| `pnpm api:check`        | Check generated API types against `contract/openapi.json`                |
| `pnpm check`            | Fast gate: lint, format check, knip, API check, and unit tests           |
| `pnpm verify`           | Full gate (`pre-push`): lint, format check, knip, API check, test, build |

Before submitting changes, run:

```bash
pnpm verify
```

## Project structure

```text
src/
├── api/              # API client, services, query keys, generated OpenAPI types
├── assets/           # Logo and custom SVG assets
├── components/       # Shared UI primitives, data table, layouts, dialogs
├── constants/        # App config, routes, and theme presets
├── context/          # React context providers (search command palette)
├── features/         # Feature modules (auth, dashboard, errors, products, settings)
├── hooks/            # Reusable React hooks (auth, data tables, sidebar nav, theme)
├── lib/              # Shared helpers, formatters, cookies, route guards, error handling
├── mocks/            # MSW handlers and fixtures
├── plugins/          # Plugin setup and i18next locales (id, en)
├── routes/           # TanStack Router file-based routes and beforeLoad guards
├── stores/           # Zustand stores (auth, theme, sidebar config)
├── styles/           # Tailwind CSS entry, theme tokens, and theme presets
├── test-utils/       # Shared test helpers
├── types/            # Shared TypeScript and i18next types
├── utils/            # Environment validation and utilities
└── validators/       # Zod schemas and payload normalizers
```

## API contract

The OpenAPI specification at `contract/openapi.json` is the source of truth for API types, designed to pair with [nestjs-starter](https://github.com/alimurrofid/nestjs-starter).

When the backend contract changes, update the snapshot and regenerate the client types:

```bash
pnpm api:generate
pnpm api:check
```

Generated types in `src/api/schema.d.ts` should not be edited manually.

The frontend and backend must use compatible versions of the API contract.

## Acknowledgements

This project builds on the work of:

- [shadcn-admin](https://github.com/satnaing/shadcn-admin) by [satnaing](https://github.com/satnaing).

Original MIT license and copyright notices are retained in the [`LICENSE`](./LICENSE) file.

## License

[MIT](./LICENSE) © 2026 [alimurrofid](https://github.com/alimurrofid)
