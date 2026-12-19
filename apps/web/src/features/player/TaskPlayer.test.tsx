import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { MicroTask } from '@ilmek/shared';
import { createRepo, useAppStore } from '../../store';
import { TaskPlayer } from './TaskPlayer';

const TEST_TASK: MicroTask = {
  taskId: 'task-test-1',
  topicId: 'm3-toplama',
  minutes: 5,
  title: 'Onlukları Birleştirelim',
  steps: [
    { kind: 'explain', text: 'Önce birlikleri, sonra onlukları toplayalım.' },
    { kind: 'example', text: 'Örnek: 20 + 15 = 35.' },
  ],
  check: {
    stem: '20 + 14 kaç eder?',
    options: ['32', '34', '36'],
    correctIndex: 1,
    explainShort: '20 ile 14 toplamı 34 eder.',
  },
  verification: { checks: ['schema', 'recompute'], solverAgrees: true },
};

describe('TaskPlayer', () => {
  beforeEach(() => {
    useAppStore.getState().setRepo(createRepo(`task-player-test-${Math.random()}`));
  });

  it('adımları geçip mini kontrolde ilk doğruyla tebrik ekranı gösterir ve ok döner', () => {
    const onDone = vi.fn();
    render(<TaskPlayer task={TEST_TASK} onDone={onDone} />);

    expect(screen.getByTestId('task-step-text').textContent).toContain('birlikleri');
    fireEvent.click(screen.getByTestId('task-next-step'));
    expect(screen.getByTestId('task-step-text').textContent).toContain('Örnek');
    fireEvent.click(screen.getByTestId('task-next-step'));

    expect(screen.getByTestId('task-check-stem').textContent).toContain('20 + 14');
    fireEvent.click(screen.getByTestId('task-option-1'));

    expect(screen.getByTestId('task-complete')).toBeTruthy();
    expect(onDone).toHaveBeenCalledWith('ok');
  });

  it('hata bildir onaylandığında öğeyi repoda işaretler ve onFlagged çağırır', async () => {
    const onDone = vi.fn();
    const onFlagged = vi.fn();
    render(<TaskPlayer task={TEST_TASK} onDone={onDone} onFlagged={onFlagged} />);

    fireEvent.click(screen.getByTestId('task-flag-button'));
    fireEvent.click(screen.getByTestId('confirm-dialog-ok'));

    await waitFor(async () => {
      expect(await useAppStore.getState().repo.isFlagged('task-test-1')).toBe(true);
    });
    expect(onFlagged).toHaveBeenCalledWith('task-test-1');
  });
});
