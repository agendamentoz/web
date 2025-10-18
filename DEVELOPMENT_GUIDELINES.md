# Development Guidelines - Financial Management System

## Project Overview
Financial Management System with authentication, registrations management, financial operations, and reporting capabilities.

## Architecture Principles

### 1. Authentication
- Simple username/password authentication (no Supabase initially)
- Protected routes requiring authentication
- Session management

### 2. Route Management
- **All routes MUST be managed in App.tsx**
- Use React Router DOM for navigation
- Each screen must have its own complete URL
- No nested route files - centralized routing only

### 3. Data Operations
- **All data operations MUST be centralized**
- Create a dedicated data layer/service layer
- Easy to swap data sources later (localStorage → API → Database)
- Consistent error handling across all data operations
- Use React Query for state management and caching

### 4. Modal Usage Policy
- **Modals should be used ONLY when explicitly requested**
- Default approach: Each page has its own URL and loads completely
- Prefer full page navigation over modal overlays
- Exception: Confirmation dialogs, alerts, and small contextual actions

## UI/UX Standards

### 5. Design System
- **Follow shadcn/ui patterns exclusively**: https://ui.shadcn.com/
- Use design tokens from index.css and tailwind.config.ts
- No direct color usage in components - always use semantic tokens
- All colors must be in HSL format

### 6. Page Templates
- **Dashboard**: Follow https://ui.shadcn.com/examples/dashboard
- **Registration Management**: Follow https://ui.shadcn.com/examples/tasks
  - Applies to: Residences, Cost Centers, Categories, Providers
- Consistent header, sidebar, and content area structure
- Use data tables for list views with sorting, filtering, and pagination

### 7. Sidebar Structure
```
├── Dashboard
├── Registrations/
│   ├── Residences
│   ├── Cost Centers  
│   ├── Categories
│   └── Providers
├── Financial Management
└── Reports
```

## Code Standards

### 8. Internationalization (i18n)
- **ALL strings must be internationalized**
- Support for PT-BR and EN languages
- Use react-i18next for translation management
- No hardcoded strings in components
- Translation keys should be descriptive: `pages.dashboard.title`

### 9. Testing Requirements
- **Every screen MUST have corresponding tests**
- Unit tests for all components using React Testing Library
- Integration tests for complete user flows
- Test files should be co-located: `ComponentName.test.tsx`
- Minimum coverage requirements to be defined

### 10. File Organization
```
src/
├── components/
│   ├── ui/                 # shadcn components
│   ├── layout/            # Layout components
│   └── shared/            # Reusable components
├── pages/                 # Route components
├── services/              # Data layer (centralized)
├── hooks/                 # Custom hooks
├── types/                 # TypeScript definitions
├── locales/               # i18n translation files
├── __tests__/             # Global test utilities
└── lib/                   # Utilities
```

### 11. Naming Conventions
- **Components**: PascalCase (`UserProfile.tsx`)
- **Files**: PascalCase for components, camelCase for utilities
- **Variables**: camelCase
- **Constants**: UPPER_SNAKE_CASE
- **Database entities**: PascalCase (`Residence`, `CostCenter`)

### 12. TypeScript Standards
- Strict TypeScript configuration
- Define interfaces for all data structures
- No `any` types - use proper typing
- Export types from dedicated type files

## Entity Structure

### 13. Core Entities
```typescript
// Example entity structures
interface Residence {
  id: string;
  name: string;
  address: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface CostCenter {
  id: string;
  name: string;
  description?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface Provider {
  id: string;
  name: string;
  document: string;
  email?: string;
  phone?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

## Development Workflow

### 14. Feature Development Process
1. Create/update types if needed
2. Implement data service methods
3. Create page component following UI patterns
4. Add route to App.tsx
5. Add translations
6. Write comprehensive tests
7. Update navigation if needed

### 15. Code Quality
- Use ESLint and Prettier for code formatting
- Pre-commit hooks for linting and testing
- Code reviews required for all changes
- Follow React best practices and hooks rules

## Performance Guidelines

### 16. Optimization
- Lazy load pages with React.lazy()
- Use React Query for data caching
- Optimize images and assets
- Bundle size monitoring

## Documentation Requirements

### 17. Documentation Standards
- README.md with setup instructions
- Component documentation with examples
- API/Service documentation
- Update this guidelines file as patterns evolve

---

**Note**: These guidelines are living documentation and should be updated as the project evolves and new patterns are established.