// @vitest-environment jsdom

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FaviconImg } from '../FaviconImg';

describe('FaviconImg', () => {
  it('renders a local initial without loading an external icon', () => {
    const { container } = render(<FaviconImg domain="app.example.com" />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toBe('A');
  });
});
