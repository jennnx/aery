import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

const PlaceholderComponent = () => <div>Aery web app test placeholder</div>;

describe('test infrastructure', () => {
  it('renders the placeholder component', () => {
    render(<PlaceholderComponent />);
    expect(screen.getByText('Aery web app test placeholder')).toBeDefined();
  });
});
