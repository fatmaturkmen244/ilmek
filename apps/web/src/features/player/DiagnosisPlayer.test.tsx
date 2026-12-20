import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { DiagKit } from '@ilmek/shared';
import { DiagnosisPlayer } from './DiagnosisPlayer';

const TEST_KIT: DiagKit = {
  kitId: 'kit-test',
  grade: 3,
  subject: 'matematik',
  reviewStatus: 'auto_verified',
  generatedAt: 1700000000,
  items: [
    {
      itemId: 't1-m',
      topicId: 't1',
      level: 'medium',
      stem: 'Orta soru 1: 8 + 7 kaç eder?',
      options: ['14', '15', '16'],
      correctIndex: 1,
      explainShort: '8 + 7 = 15.',
      verification: { checks: ['schema', 'recompute'], solverAgrees: true },
    },
    {
      itemId: 't1-e',
      topicId: 't1',
      level: 'easy',
      stem: 'Kolay soru 1: 4 + 3 kaç eder?',
      options: ['6', '7', '8'],
      correctIndex: 1,
      explainShort: '4 + 3 = 7.',
      verification: { checks: ['schema', 'recompute'], solverAgrees: true },
    },
    {
      itemId: 't2-m',
      topicId: 't2',
      level: 'medium',
      stem: 'Orta soru 2: 10 - 4 kaç eder?',
      options: ['5', '6', '7'],
      correctIndex: 1,
      explainShort: '10 - 4 = 6.',
      verification: { checks: ['schema', 'recompute'], solverAgrees: true },
    },
  ],
};

describe('DiagnosisPlayer', () => {
  it('planNextItem sırasıyla ilerler: orta soru yanlışsa kolay soruyu sorar, doğruysa atlar', async () => {
    const onDone = vi.fn();
    render(<DiagnosisPlayer kit={TEST_KIT} onDone={onDone} />);

    // İlk soru t1-m
    expect(screen.getByTestId('diagnosis-stem').textContent).toContain('Orta soru 1');
    // Yanlış seçenek (0) seç → t1-e gelmeli
    fireEvent.click(screen.getByTestId('diagnosis-option-0'));
    expect(screen.getByTestId('diagnosis-stem').textContent).toContain('Kolay soru 1');

    // t1-e doğru seç (1) → t2-m gelmeli
    fireEvent.click(screen.getByTestId('diagnosis-option-1'));
    expect(screen.getByTestId('diagnosis-stem').textContent).toContain('Orta soru 2');

    // t2-m doğru seç (1) → bitmeli ve olumlu ekran görünmeli
    fireEvent.click(screen.getByTestId('diagnosis-option-1'));
    await waitFor(() => {
      expect(screen.getByTestId('diagnosis-complete')).toBeTruthy();
      expect(screen.getByTestId('celebration-burst')).toBeTruthy();
    });
    expect(screen.getByText(/Harika! Şimdi birlikte güçlendirelim/i)).toBeTruthy();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith([
      { itemId: 't1-m', chosen: 0 },
      { itemId: 't1-e', chosen: 1 },
      { itemId: 't2-m', chosen: 1 },
    ]);
  });

  it('onDone kaydı tamamlanana kadar data-saved="false" ve kaydediliyor durumunu gösterir', async () => {
    let resolveSave!: () => void;
    const onDone = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSave = resolve;
        }),
    );
    render(<DiagnosisPlayer kit={TEST_KIT} onDone={onDone} />);

    fireEvent.click(screen.getByTestId('diagnosis-option-1')); // t1-m doğru
    fireEvent.click(screen.getByTestId('diagnosis-option-1')); // t2-m doğru

    expect(screen.getByTestId('diagnosis-complete').getAttribute('data-saved')).toBe('false');
    resolveSave();

    await waitFor(() => {
      expect(screen.getByTestId('diagnosis-complete').getAttribute('data-saved')).toBe('true');
    });
  });
});
