# Testing Setup Guide

## Running Tests

To run tests in this project, use the following commands:

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Test Structure

- All test files should be named `ComponentName.test.tsx`
- Tests are co-located with their components
- Global test utilities are in `src/__tests__/`

## Available Test Utilities

### Custom Render
Use the custom render function from `src/__tests__/test-utils.tsx` which includes all necessary providers:

```tsx
import { render } from '../__tests__/test-utils';
import { MyComponent } from './MyComponent';

// This automatically wraps with QueryClient, Router, etc.
const { container, getByText } = render(<MyComponent />);
```

### Testing with i18n
All translation keys are available in tests. The test setup automatically initializes i18n.

### Example Test Structure

```tsx
import { describe, it, expect } from 'vitest';
import { render } from '../__tests__/test-utils';
import { MyComponent } from './MyComponent';

describe('MyComponent', () => {
  it('renders without crashing', () => {
    const { container } = render(<MyComponent />);
    expect(container).toBeInTheDocument();
  });

  it('displays expected content', () => {
    const { getByText } = render(<MyComponent />);
    expect(getByText('Expected Text')).toBeInTheDocument();
  });
});
```

## Coverage Requirements

- Minimum 80% overall coverage
- All new components must have tests
- All pages must have basic render tests