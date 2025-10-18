# Manual Setup Instructions

## Package.json Scripts

Since package.json cannot be modified automatically, please add these scripts manually:

```json
{
  "scripts": {
    "test": "vitest",
    "test:watch": "vitest --watch", 
    "test:coverage": "vitest --coverage"
  }
}
```

## i18n Configuration ✅ DONE

- ✅ Installed react-i18next and i18next
- ✅ Created translation files for PT-BR and EN
- ✅ Configured i18n initialization in `src/lib/i18n.ts`
- ✅ Added i18n import to main.tsx
- ✅ Created LanguageSwitch component
- ✅ Created useTranslation hook

## Testing Configuration ✅ DONE

- ✅ Installed vitest, @testing-library/react, jest-dom, user-event
- ✅ Created vitest.config.ts
- ✅ Set up test utilities in `src/__tests__/`
- ✅ Created example tests
- ✅ Configured test environment with jsdom

## Type Definitions ✅ DONE

- ✅ Created comprehensive types in `src/types/index.ts`
- ✅ Defined all core entities (Residence, CostCenter, Category, Provider)
- ✅ Added authentication and UI types

## Next Steps

1. Manually add the test scripts to package.json
2. Run `npm run test` to verify everything is working
3. Start implementing the authentication system
4. Build the core application structure