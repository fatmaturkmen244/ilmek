import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WelcomeDecor } from './WelcomeDecor';

describe('WelcomeDecor', () => {
  it('yalnızca süs: ekran okuyucuya kapalı ve dokunmayı geçirir', () => {
    render(<WelcomeDecor />);
    const decor = screen.getByTestId('welcome-decor');
    expect(decor.getAttribute('aria-hidden')).toBe('true');
    expect(decor.className).toContain('pointer-events-none');
  });
});
