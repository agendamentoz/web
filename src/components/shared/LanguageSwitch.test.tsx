import { describe, it, expect } from 'vitest';
import { render } from '../../__tests__/test-utils';
import { LanguageSwitch } from './LanguageSwitch';

describe('LanguageSwitch', () => {
  it('renders without crashing', () => {
    const { container } = render(<LanguageSwitch />);
    expect(container).toBeInTheDocument();
  });

  it('displays globe icon', () => {
    const { container } = render(<LanguageSwitch />);
    const globeIcon = container.querySelector('svg');
    expect(globeIcon).toBeInTheDocument();
  });
});