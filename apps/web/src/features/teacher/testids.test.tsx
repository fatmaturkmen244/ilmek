import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { createRepo, useAppStore } from '../../store';
import { DefterImportDialog, QrDisplay, VerifyBanner } from '../qr';
import { fixtureDefter, signedDefter } from '../qr/testFixture';
import { DiffBand } from './DiffBand';
import { unlockTeacher } from './unlock';
import { EditPage } from './EditPage';
import { FirstDayCard } from './FirstDayCard';
import { SenderPage } from './SenderPage';
import { TeacherHome } from './TeacherHome';

afterEach(cleanup);

// e2e testleri (K1) bu adlara dayanır; adı değiştirmeden önce K1'e haber verin.
async function boot(role: 'sender' | 'receiver' | 'student' = 'sender') {
  const repo = createRepo(`ids-${Math.random()}`);
  await repo.saveActive(fixtureDefter());
  await repo.saveSettings({ consent: false, aiEnabled: false, role });
  unlockTeacher();
  useAppStore.getState().setRepo(repo);
  await useAppStore.getState().hydrate();
}
const wrap = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe('data-testid sözleşmesi', () => {
  it('qr: QrDisplay', async () => {
    render(<QrDisplay defter={fixtureDefter()} />);
    await screen.findByTestId('qr-image');
    for (const id of [
      'qr-display',
      'qr-code-text',
      'qr-fullscreen',
      'qr-download',
      'qr-copy',
      'qr-print',
    ])
      expect(screen.getByTestId(id)).toBeTruthy();
    expect(screen.getByTestId('qr-code-text').textContent).toMatch(/^ILM1:/);
  });

  it('qr: DefterImportDialog sekmeleri, yapıştırma ve hata kodu', async () => {
    render(<DefterImportDialog onImported={() => undefined} />);
    for (const id of [
      'qr-import-dialog',
      'qr-import-tab-camera',
      'qr-import-tab-image',
      'qr-import-tab-paste',
    ])
      expect(screen.getByTestId(id)).toBeTruthy();
    fireEvent.click(screen.getByTestId('qr-import-tab-image'));
    expect(screen.getByTestId('qr-import-file')).toBeTruthy();
    fireEvent.click(screen.getByTestId('qr-import-tab-paste'));
    fireEvent.change(screen.getByTestId('qr-import-paste'), { target: { value: 'XYZ:1' } });
    fireEvent.click(screen.getByTestId('qr-import-submit'));
    const err = await screen.findByTestId('qr-import-error');
    expect(err.getAttribute('data-error')).toBe('BAD_PREFIX');
  });

  it('qr: VerifyBanner', async () => {
    expect((await signedDefter()).sig).toBeTruthy();
    render(<VerifyBanner status="signed_valid" hasPostSignProgress />);
    expect(screen.getByTestId('verify-banner').getAttribute('data-status')).toBe('signed_valid');
    expect(screen.getByTestId('verify-post-sign-progress')).toBeTruthy();
  });

  it('teacher: rol, çıkış, ilk gün, fark, özet ve konu durumu', async () => {
    await boot('sender');
    wrap(<TeacherHome />);
    expect(await screen.findByTestId('teacher-role-sender')).toBeTruthy();
    expect(screen.getByTestId('teacher-role-receiver')).toBeTruthy();
    cleanup();

    wrap(<SenderPage />);
    expect(await screen.findByTestId('sender-save-baseline')).toBeTruthy();
    cleanup();

    wrap(<FirstDayCard defter={fixtureDefter()} />);
    expect(screen.getByTestId('first-day-card')).toBeTruthy();
    cleanup();

    wrap(<DiffBand baseline={null} current={fixtureDefter()} />);
    expect(screen.getByTestId('diff-band')).toBeTruthy();
    cleanup();

    wrap(<EditPage />);
    for (const id of [
      'handoff-generate',
      'handoff-line-1',
      'handoff-line-2',
      'handoff-approve-sign',
    ])
      expect(await screen.findByTestId(id)).toBeTruthy();
    expect(['none', 'draft']).toContain(
      screen.getByTestId('handoff-status').getAttribute('data-status'),
    );
    const topicId = fixtureDefter().topics[0]!.id;
    const sel = screen.getByTestId(`topic-state-${topicId}`);
    expect(sel.getAttribute('data-state')).toBeTruthy();
    fireEvent.click(screen.getByTestId('handoff-generate'));
    await waitFor(() => expect(screen.getByTestId('handoff-line-1')).toBeTruthy());
    await waitFor(() =>
      expect((screen.getByTestId('handoff-line-1') as HTMLTextAreaElement).value).not.toBe(''),
    );
    fireEvent.click(screen.getByTestId('handoff-approve-sign'));
    await waitFor(() =>
      expect(screen.getByTestId('handoff-status').getAttribute('data-status')).toBe('approved'),
    );
  });
});
