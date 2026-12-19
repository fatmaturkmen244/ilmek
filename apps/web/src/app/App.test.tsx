import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App kabuğu', () => {
  it('başlığı gösterir', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Yoldaş Sınıf' })).toBeTruthy();
  });
});
