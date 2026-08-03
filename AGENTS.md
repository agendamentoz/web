# AGENTS.md

## Project
Scheduling/calendar system ("Agenda Fácil") — React 18, Vite, TypeScript, shadcn/ui, Tailwind, Supabase backend, i18n (PT-BR default).

## Quickstart
```bash
npm install
npm run dev          # http://localhost:8080
```

## Exact Commands
- `npm run dev` — dev server on port 8080 (host `::`)
- `npm run build` — production build with base path `/calendary/` and PWA enabled
- `npm run build:dev` — development build
- `npm run preview` — preview production build
- `npm run lint` — ESLint only

**No test scripts are in `package.json` yet.** If you add them, use:
```json
"test": "vitest",
"test:watch": "vitest --watch",
"test:coverage": "vitest --coverage"
```

## Architecture
- **Service registry**: `bootstrap.tsx` registers all Supabase services (`auth`, `appointment`, `room`, `user`) via `registerService(name, service)`. Access at runtime with `getService(name)` from `@/services`.
- **All routes live in `App.tsx`** — no nested route files. Dashboard routes are nested under `/dashboard`. Add new pages there, then wire into `BrowserRouter` with `basename="/calendary/"` in production.
- **Data flow**: Component → `getService()` → Supabase → React Query → UI.
- **State**: React Query for server state; Context for auth (`AuthContext`) and theme (`ThemeContext`).
- **Parameters system**: `lib/parameters.ts` extracts `?parameters[key]=value` from URL into localStorage under key `calendary` during bootstrap, then strips them from the URL.

## Toolchain Quirks
- **Vite base path**: production builds at `/calendary/`; dev uses `/`. This affects asset paths and `BrowserRouter basename`.
- **PWA**: enabled only in production via `vite-plugin-pwa` with prompt registration.
- **lovable-tagger**: injected only in development; it can conflict with FullCalendar (the codebase has commented-out suppression blocks if warnings return).
- **ESBuild**: `this-is-undefined-in-esm` is silenced.

## TypeScript
- **Not strict**: `tsconfig.json` has `noImplicitAny: false`, `strictNullChecks: false`, `noUnusedLocals: false`.
- Path alias `@/` → `src/`. Also configured in `vitest.config.ts` and `vite.config.ts`.

## ESLint
- `@typescript-eslint/no-unused-vars` is **off** globally.
- `react-hooks/rules-of-hooks` is **off** inside `src/schemas/**/*.ts`.

## Testing
- **Vitest + jsdom + React Testing Library**. Setup file: `src/__tests__/setup.ts` (configures i18n and mocks `IntersectionObserver`).
- Use the custom render from `src/__tests__/test-utils.tsx` (includes `QueryClientProvider`, `TooltipProvider`, `BrowserRouter`).
- Co-locate tests: `ComponentName.test.tsx`.
- Coverage excludes `src/__tests__/` and config files.

## Conventions
- **i18n**: All user-facing strings must use the custom `useTranslation` hook from `@/hooks/useTranslation` (wraps react-i18next and persists language to localStorage). Default language is `pt-BR`; fallback is `en`. Translation files: `src/locales/pt-BR.json` and `en.json`.
- **shadcn/ui**: Components live in `src/components/ui/` — do not modify directly (shadcn-managed). Use semantic HSL color tokens from `index.css`. Follow shadcn patterns exclusively.
- **Modal policy**: Avoid modals unless explicitly requested. Default to full-page navigation with its own URL.
- **File naming**: Components/Types in PascalCase; utilities in camelCase; constants in UPPER_SNAKE_CASE.

## Adding a Feature (workflow)
1. Define/update types in `src/types/` (by domain: `user.ts`, `appointment.ts`, `room.ts`, etc.).
2. Create Zod schema in `src/schemas/`.
3. Implement service in **both** `src/services/local/` and `src/services/supabase/`.
4. Register in `bootstrap.tsx` if new.
5. Create page in `src/pages/` and add route in `App.tsx`.
6. Add translations to both locale files.
7. Write co-located tests using custom render.
8. Update sidebar navigation if needed.

## Environment / Secrets
- `.env` is committed and contains public `VITE_*` variables (Supabase URL/key, dev credentials, app metadata). No server-side secrets.
- Supabase edge functions and migrations live in `supabase/`.

## References
- `CLAUDE.md` — more detailed project overview and development commands.
- `DEVELOPMENT_GUIDELINES.md` — broader design system and entity guidelines (some stale references to financial management naming, but workflow rules are still valid).
- `SETUP_MANUAL.md` — mentions adding test scripts to `package.json`.
