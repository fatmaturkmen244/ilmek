import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BalloonCelebration } from './BalloonCelebration';

describe('BalloonCelebration', () => {
  it('balonları pointer-events-none katmanda gösterir ve tıklanan balonları patlatıp sayar', () => {
    render(<BalloonCelebration />);

    const layer = screen.getByTestId('balloon-celebration');
    expect(layer.className).toContain('pointer-events-none');
    expect(screen.queryByTestId('balloon-pop-counter')).toBeNull();

    fireEvent.click(screen.getByTestId('celebration-balloon-0'));
    fireEvent.click(screen.getByTestId('celebration-balloon-1'));
    fireEvent.click(screen.getByTestId('celebration-balloon-2'));

    expect(screen.getByTestId('balloon-pop-counter').textContent).toContain('3 balon patlattın!');
  });
});
