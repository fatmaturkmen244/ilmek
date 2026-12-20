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

  it('adımları geçip mini kontrolde ilk doğruyla tebrik ekranı gösterir ve ok döner', async () => {
    const onDone = vi.fn();
    render(<TaskPlayer task={TEST_TASK} onDone={onDone} />);

    expect(screen.getByTestId('task-step-text').textContent).toContain('birlikleri');
    fireEvent.click(screen.getByTestId('task-next-step'));
    expect(screen.getByTestId('task-step-text').textContent).toContain('Örnek');
    fireEvent.click(screen.getByTestId('task-next-step'));

    expect(screen.getByTestId('task-check-stem').textContent).toContain('20 + 14');
    fireEvent.click(screen.getByTestId('task-option-1'));

    await waitFor(() => {
      expect(screen.getByTestId('task-complete')).toBeTruthy();
      expect(screen.getByTestId('celebration-burst')).toBeTruthy();
    });
    expect(onDone).toHaveBeenCalledWith('ok');
  });

  it('ilk yanlış denemede ceza yerine yumuşak sarı ipucu kartını açar', () => {
    render(<TaskPlayer task={TEST_TASK} onDone={vi.fn()} />);

    fireEvent.click(screen.getByTestId('task-next-step'));
    fireEvent.click(screen.getByTestId('task-next-step'));
    fireEvent.click(screen.getByTestId('task-option-0'));

    expect(screen.getByTestId('task-gentle-hint')).toBeTruthy();
    expect(screen.queryByTestId('task-complete')).toBeNull();
  });

  it('onDone kaydı tamamlanana kadar data-saved="false" ve kaydediliyor durumunu gösterir', async () => {
    let resolveSave!: () => void;
    const onDone = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSave = resolve;
        }),
    );
    render(<TaskPlayer task={TEST_TASK} onDone={onDone} />);

    fireEvent.click(screen.getByTestId('task-next-step'));
    fireEvent.click(screen.getByTestId('task-next-step'));
    fireEvent.click(screen.getByTestId('task-option-1'));

    expect(screen.getByTestId('task-complete').getAttribute('data-saved')).toBe('false');
    resolveSave();

    await waitFor(() => {
      expect(screen.getByTestId('task-complete').getAttribute('data-saved')).toBe('true');
    });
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

  it('metin içeren Türkçe görevinde mini kontrol sorusu gelince metni ekranda tutar', () => {
    const readingTask: MicroTask = {
      ...TEST_TASK,
      taskId: 'task-turkce-1',
      title: 'Kısa Metni Anlayalım',
      steps: [
        {
          kind: 'explain',
          passage: 'Ali parka gitti, mavi bir top buldu.',
          text: 'Önce kısa metni dikkatle okuyalım.',
        },
        {
          kind: 'example',
          text: 'Metindeki renge dikkat edelim.',
        },
      ],
      check: {
        stem: 'Top ne renkti?',
        options: ['Kırmızı', 'Mavi', 'Sarı'],
        correctIndex: 1,
        explainShort: 'Metinde topun mavi olduğu yazıyor.',
      },
    };

    render(<TaskPlayer task={readingTask} onDone={vi.fn()} />);

    fireEvent.click(screen.getByTestId('task-next-step'));
    fireEvent.click(screen.getByTestId('task-next-step'));

    expect(screen.getByTestId('task-check-stem').textContent).toContain('Top ne renkti?');
    expect(screen.getByTestId('task-check-passage').textContent).toContain(
      'Ali parka gitti, mavi bir top buldu.',
    );
  });
});
