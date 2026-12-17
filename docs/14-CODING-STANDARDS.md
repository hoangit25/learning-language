
# Coding Standards

## 1. General Principles

- Prefer readable code.
- Keep functions focused.
- Avoid unnecessary abstraction.
- Avoid duplicated business logic.
- Follow existing repository conventions.
- Use explicit types.
- Handle errors intentionally.

## 2. TypeScript

- Enable strict type checking where practical.
- Avoid any.
- Avoid unsafe type assertions.
- Validate external data at runtime.
- Keep DTOs explicit.
- Do not use frontend types as a substitute for backend validation.

## 3. NestJS

- Controllers handle HTTP concerns.
- Services handle application logic.
- Repositories handle persistence where the chosen ORM architecture requires them.
- DTOs validate input.
- Guards and policies enforce access.
- Modules should have clear ownership.

Do not place all business logic in controllers.

## 4. React

- Use reusable components where they provide real value.
- Keep server state separate from local UI state.
- Avoid unnecessary global state.
- Handle loading, error and empty states.
- Keep API access in an organized service layer.
- Do not duplicate backend business rules as authoritative frontend logic.

## 5. Python / FastAPI

- Use type annotations.
- Validate request models.
- Separate provider integration from API routing.
- Set explicit timeouts.
- Normalize provider errors.
- Never log API keys.

## 6. Naming

Use consistent naming conventions.

- Components: PascalCase.
- Variables and functions: camelCase.
- Constants: follow repository convention.
- Database naming: choose one convention and apply consistently.
- API paths: use consistent resource naming.

## 7. Dependencies

Before adding a dependency:
1. Check whether the functionality already exists.
2. Check maintenance and compatibility.
3. Explain why it is needed.
4. Avoid adding dependencies for trivial functionality.

## 8. Code Review

Review:
- Correctness.
- Security.
- Error handling.
- Performance.
- Tests.
- Maintainability.
- Documentation.

## 9. Tooling Baseline

Approved in DEC-011:

- Package manager: pnpm 9 with a committed `pnpm-lock.yaml`.
- Node.js: >= 20.
- Lint: ESLint 8.56 with the legacy root `.eslintrc.cjs` (flat config requires approval).
- Formatting: Prettier 3 with `prettier.config.js`; Markdown is not auto-reformatted.
- Type checking: `tsc --noEmit` per workspace, sharing the root `tsconfig.json` base.

Each workspace declares `lint`, `typecheck` and (where applicable) `test` scripts.
Root scripts aggregate them with `pnpm -r --if-present run <script>`.
Do not add per-app duplicate ESLint/Prettier configuration; extend the root configuration instead.

Workspace packages that are consumed at runtime by a Node app are compiled before use:
`packages/shared-config` builds to `dist/` (CommonJS + `.d.ts`) and the root `dev`, `typecheck`,
`test` and `test:coverage` scripts run `pnpm build:packages` first. Never point a Node package's
`main` at a `.ts` file; frontends resolve source through a Vite alias instead.

Environment validation has exactly one schema (`packages/shared-config`, `envSchema`). Applications
adapt it; they must not re-declare the variables with different defaults.

Test runners:
- `apps/web`: Vitest + jsdom + Testing Library.
- `apps/api`: Jest + ts-jest (NestJS default; `reflect-metadata` is loaded through `setupFiles`).

NestJS note: `@typescript-eslint/consistent-type-imports` is disabled for `apps/api` because
converting constructor parameter types to type-only imports erases the `design:paramtypes`
metadata and breaks dependency injection.
