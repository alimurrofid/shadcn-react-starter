---
name: conventional-commit
description: Standard procedure for auditing git diffs, grouping commits atomically, writing Conventional Commits, and requesting user approval before committing.
---

# Conventional Commit Skill

Use this skill whenever you are about to commit, reorganize git history, or when the user asks to commit changes.

## 1. Absolute Rules

> [!CAUTION]
> **STRICTLY FORBIDDEN** to run `git add .` / `git add -A` blindly or `git commit` without explicit user approval. Present a commit plan first and wait.
>
> **FORBIDDEN** to add AI attribution, watermarks, `Co-Authored-By` trailers, or `Generated with ...` unless the user explicitly requests it.

## 2. Workflow

```mermaid
flowchart TD
    S1["1. Audit: git status --short and git diff"] --> S2["2. Group files by single responsibility"]
    S2 --> S3["3. Choose type and scope"]
    S3 --> S4["4. Present commit plan"]
    S4 --> S5{"5. User approves?"}
    S5 -->|No| S4
    S5 -->|Yes| S6["6. Stage specific files and commit per group"]
```

### Step 1: Audit

```bash
git status --short
git diff --stat
git diff
```

Review every modified, added, and deleted file. Check whether unrelated user work is present; never revert it.

### Step 2: Group atomically

Do not combine:

- UI refactors with bug fixes.
- Dependency updates with feature work.
- Generated files with source changes unless they are part of the same change.
- Documentation-only changes with runtime behavior unless the user asks for one commit.

### Step 3: Format

```text
<type>(<scope>): <short imperative subject in lowercase>

[optional body explaining why]
[optional footer: BREAKING CHANGE or issue reference]
```

Allowed types (aligned with `cz_conventional_commits` in `cz.yaml`):

- `feat` — new feature
- `fix` — bug fix
- `refactor` — restructuring without behavior change
- `perf` — performance improvement
- `test` — test-only change
- `docs` — documentation
- `style` — formatting/whitespace only
- `chore` — maintenance, tooling, dependencies
- `build` — build system or package metadata
- `ci` — CI workflow changes
- `revert` — revert a previous commit

### Step 4: Present the plan

```markdown
### Commit Plan

1. **Group 1**: `feat(products): add server-side filters`
   - Files: `src/features/products/index.tsx`, `src/api/services/products.ts`
   - Summary: Adds filters and query invalidation.

2. **Group 2**: `docs(agents): add conventional commit skill`
   - Files: `AGENTS.md`, `.agents/skills/conventional-commit/SKILL.md`
   - Summary: Documents commit workflow and approval rules.
```

Ask explicitly: **"Do you approve this commit plan?"**

### Step 5: Commit after approval

```bash
git add <specific-file-1> <specific-file-2>
git commit -m "type(scope): subject"
```

Repeat per group. Do not stage unrelated files.

## 3. Frontend Scopes

Common scopes for `shadcn-react-starter`:

- `auth` — login, session, CSRF, route guard
- `api` — client, schema, services, query keys, errors
- `ui` — shared components and shadcn primitives
- `table` — data table, filters, pagination, columns
- `forms` — validators, form dialog, input components
- `theme` — colors, radius, dark mode, sidebar config
- `i18n` — locales and language switcher
- `nav` — sidebar, header, breadcrumbs, command menu
- `dashboard`, `products`, `users`, `roles`, `permissions`, `access`, `menus` — resource pages
- `profile` — profile and password
- `router` — routes, guards, redirects, `routeTree.gen.ts`
- `config` — env, constants, Vite/Vitest config
- `test` — tests only
- `deps` — dependency updates
- `docs` — README, AGENTS, skills
- `ci` — GitHub Actions workflows and templates

Examples:

- `feat(products): add server-side column filters`
- `fix(users): invalidate list cache after edit`
- `refactor(nav): move search trigger beside sidebar toggle`
- `docs(agents): add conventional commit skill`
- `chore(deps): remove unused @radix-ui/react-icons dependency`

## 4. Repository Notes

- Use `pnpm` only.
- Never commit `.env`, `node_modules`, `dist`, `coverage`, `.vitest-attachments`, or local logs.
- Keep `contract/openapi.json` and `src/api/schema.d.ts` in the same commit when contract changes; verify with `pnpm api:check`.
- Regenerate `src/routeTree.gen.ts` with `pnpm exec vite build` (or `pnpm build`) whenever files under `src/routes/**` change.
- Run `pnpm lint`, `pnpm format:check`, `pnpm knip`, `pnpm test`, and `pnpm build` before proposing non-trivial commits.
- Preserve user changes. If unrelated modified files exist, exclude them from the commit plan.
- Do not claim generated screenshots/assets are authored by the project owner unless true.
