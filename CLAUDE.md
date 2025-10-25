# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **scheduling/calendar management system** built with React, TypeScript, Vite, and shadcn/ui. The application manages appointments, rooms, users (trainees/supervisors), and residences with Supabase as the backend.

## Development Commands

```bash
# Development
npm run dev              # Start dev server on port 8080
npm run build            # Production build (base: /calendary/)
npm run build:dev        # Development build
npm run preview          # Preview production build
npm run lint             # Run ESLint

# Testing
npm run test             # Run tests (requires manual package.json setup)
npm run test:watch       # Watch mode (requires manual package.json setup)
npm run test:coverage    # Coverage report (requires manual package.json setup)
```

**Note**: Test scripts may need to be manually added to package.json (see SETUP_MANUAL.md).

## Architecture

### Service Layer Pattern

The application uses a **centralized service layer** with a service registry pattern:

1. **Service Registration** (`bootstrap.tsx`): Services are registered at startup using `registerService(name, service)`
2. **Service Retrieval**: Access services via `getService(serviceName)` from `src/services/index.ts`
3. **Dual Implementation**: Each service has both local (mock) and Supabase implementations:
   - `src/services/local/*` - Mock services for development
   - `src/services/supabase/*` - Production Supabase services
   - Bootstrap determines which to use

**Available Services**: auth, appointment, room, user

### Routing Architecture

- **All routes are centralized in `App.tsx`** - never create nested route files
- Protected routes wrapped with `<ProtectedRoute>` component
- Every screen has its own complete URL path
- Uses React Router DOM v6 with nested routes under `/dashboard`

### State Management

- **React Query** (@tanstack/react-query) for server state and caching
- Context API for auth (`AuthContext`) and theme (`ThemeContext`)
- Session storage for authentication tokens

### Data Flow

```
Component → Service (via getService) → Local/Supabase → React Query → UI
```

### Parameters System

The app supports URL-based configuration via `lib/parameters.ts`:
- Parameters passed as `?parameters[key]=value` in URL
- Automatically stored in localStorage under key 'calendary'
- Removed from URL after extraction (bootstrap phase)

## Code Standards

### Internationalization (i18n)

- **All user-facing strings must be internationalized** using react-i18next
- Supported languages: PT-BR (default), EN
- Translation files: `src/locales/pt-BR.json`, `src/locales/en.json`
- Use descriptive keys: `pages.dashboard.title`, `components.sidebar.menu`
- Import via custom hook: `import { useTranslation } from "@/hooks/useTranslation"`

### UI Components

- **Follow shadcn/ui patterns exclusively**: https://ui.shadcn.com/
- Components in `src/components/ui/` - do not modify directly (shadcn managed)
- Use semantic color tokens from `index.css` - all colors in HSL format
- Reference design patterns:
  - Dashboard: https://ui.shadcn.com/examples/dashboard
  - Tables/Lists: https://ui.shadcn.com/examples/tasks

### Modal Policy

- **Avoid modals unless explicitly requested**
- Default: Each page has its own URL with full navigation
- Exception: Confirmation dialogs, alerts, small contextual actions

### Testing Requirements

- All components must have tests using Vitest + React Testing Library
- Test files co-located: `ComponentName.test.tsx`
- Use custom render from `src/__tests__/test-utils.tsx` (includes all providers)
- Tests auto-configured with i18n, QueryClient, Router

### File Organization

```
src/
├── components/
│   ├── ui/              # shadcn components (managed)
│   ├── layout/          # Layout components
│   └── shared/          # Reusable components
├── pages/               # Route components
│   └── dashboard/       # Dashboard sub-pages
├── services/            # Data layer
│   ├── local/          # Mock implementations
│   └── supabase/       # Supabase implementations
├── hooks/              # Custom hooks
├── types/              # TypeScript definitions
├── schemas/            # Zod validation schemas
├── locales/            # i18n translations
├── lib/                # Utilities (i18n, utils, parameters)
├── contexts/           # React contexts
├── integrations/       # External service integrations
└── __tests__/          # Test utilities
```

### TypeScript Conventions

- Strict mode enabled
- No `any` types - use proper typing or `unknown`
- Types in `src/types/*.ts` by domain (user, appointment, room, etc.)
- Common base interface: `BaseEntity` (id, active, createdAt, updatedAt)

### Naming Conventions

- Components/Types: PascalCase (`UserProfile.tsx`)
- Files: PascalCase for components, camelCase for utilities
- Variables/Functions: camelCase
- Constants: UPPER_SNAKE_CASE
- Service methods: camelCase verbs (login, getAppointments, createRoom)

## Key Entities

### User System
- Three profiles: `admin`, `trainee`, `supervisor`
- User roles stored in `user_roles` table
- Type: `User` from `src/types/user.ts`

### Appointments
- Supports recurring appointments (weekly, biweekly)
- Non-recurring: uses `date` field (ISO string)
- Recurring: uses `dayOfWeek` (0-6), `startDate`, `endDate`
- Type: `Appointment` from `src/types/appointment.ts`

### Authentication Flow
1. Login via auth service (Supabase or local mock)
2. Returns user + session/token
3. Stored in sessionStorage (Supabase) or manually (local)
4. AuthContext manages current user state
5. ProtectedRoute guards dashboard routes

## Development Workflow

When adding new features:

1. Define TypeScript types in `src/types/`
2. Create Zod validation schema in `src/schemas/`
3. Implement service in both `services/local/` and `services/supabase/`
4. Register service in `bootstrap.tsx` if new
5. Create page component in `src/pages/`
6. Add route to `App.tsx` (all routes centralized here)
7. Add translations to both `locales/pt-BR.json` and `locales/en.json`
8. Write tests co-located with component
9. Update sidebar navigation if needed

## Production Build Notes

- Base path: `/calendary/` (configured in vite.config.ts)
- PWA enabled in production (vite-plugin-pwa)
- Service worker with prompt registration
- Redirect handler in App.tsx for production routing

## Important Implementation Details

- **Never add nested route files** - all routes in App.tsx per DEVELOPMENT_GUIDELINES.md
- **Service registration happens in bootstrap.tsx** - called before App renders
- **Custom hooks**: useTranslation, useApiError, useNavigationProgress, useUserRole
- **Theme system**: next-themes with ThemeProvider, supports dark/light/system
- **Path alias**: `@/` maps to `src/`
- **Test setup**: `src/__tests__/setup.ts` configures global test environment
