import { describe, it, expect } from 'vitest';
import { render } from '../__tests__/test-utils';
import NotFound from './NotFound';

describe('NotFound Page', () => {
  it('renders without crashing', () => {
    const { container } = render(<NotFound />);
    expect(container).toBeInTheDocument();
  });

  it('displays 404 error', () => {
    const { getByText } = render(<NotFound />);
    expect(getByText('404')).toBeInTheDocument();
  });

  it('displays translated error message', () => {
    const { getByText } = render(<NotFound />);
    // Should display either Portuguese or English depending on language
    expect(getByText(/não encontrada|not found/i)).toBeInTheDocument();
  });
});