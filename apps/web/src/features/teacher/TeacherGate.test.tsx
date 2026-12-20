import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { createRepo, useAppStore, type Repo } from '../../store';
import { fixtureDefter } from '../qr/testFixture';
import { checkPin, hasPin, setPin, LOCK_SECONDS, MAX_FAILS } from './pin';
import { lockTeacher, unlockTeacher } from './unlock';
import { TeacherGate } from './TeacherGate';
import { ReturnPage } from './ReturnPage';
import { EditPage } from './EditPage';

let repo: Repo;
const DB = () => `kilit-${Math.random()}`;

async function boot(role: 'student' | 'sender') {
  repo = createRepo(`gate-${Math.random()}`);
  await repo.saveActive(fixtureDefter());
  await repo.saveSettings({ consent: false, aiEnabled: false, role });
  useAppStore.getState().setRepo(repo);
  await useAppStore.getState().hydrate();
}

beforeEach(async () => {
  lockTeacher();
  // Her test temiz PIN deposuyla başlar
  await new Promise<void>((res) => {
    const r = indexedDB.deleteDatabase('ilmek-ogretmen-kilit');
    r.onsuccess = r.onerror = r.onblocked = () => res();
  });
});
afterEach(cleanup);

describe('PIN deposu', () => {
  it('belirler, doğrular; yanlışta kalan deneme azalır; 5 yanlışta bekletir', async () => {
    const db = DB();
    expect(await hasPin(db)).toBe(false);
    await setPin('1234', db);
    expect(await hasPin(db)).toBe(true);
    expect(await checkPin('1234', db)).toEqual({ ok: true });
    const w = await checkPin('0000', db);
    expect(w).toEqual({ ok: false, reason: 'wrong', left: MAX_FAILS - 1 });
    for (let i = 0; i < MAX_FAILS - 2; i++) await checkPin('0000', db);
    const locked = await checkPin('0000', db, 1000);
    expect(locked).toMatchObject({ ok: false, reason: 'locked', waitSec: LOCK_SECONDS });
    // Kilitliyken doğru PIN bile kabul edilmez; süre dolunca edilir
    expect(await checkPin('1234', db, 1000 + 5000)).toMatchObject({ reason: 'locked' });
    expect(await checkPin('1234', db, 1000 + LOCK_SECONDS * 1000 + 1)).toEqual({ ok: true });
  });

  it('geçersiz PIN biçimini reddeder ve düz metin saklamaz', async () => {
    const db = DB();
    await expect(setPin('12', db)).rejects.toThrow('BAD_PIN');
    await setPin('4321', db);
    const stored = JSON.stringify(
      await new Promise((res) => {
        const rq = indexedDB.open(db);
        rq.onsuccess = () => {
          const g = rq.result.transaction('kv').objectStore('kv').get('pin');
          g.onsuccess = () => res(g.result);
        };
      }),
    );
    expect(stored).not.toContain('4321');
    expect(stored).toContain('salt');
  });
});

describe('TeacherGate', () => {
  it('öğrenci cihazında çocuk içeriğini göstermez; PIN belirleyince öğretmen cihazına çevirir', async () => {
    await boot('student');
    render(
      <MemoryRouter>
        <TeacherGate>
          <p>GİZLİ PANEL</p>
        </TeacherGate>
      </MemoryRouter>,
    );
    expect(await screen.findByTestId('teacher-gate')).toBeTruthy();
    expect(screen.queryByText('GİZLİ PANEL')).toBeNull();
    fireEvent.change(screen.getByTestId('teacher-pin-input'), { target: { value: '1234' } });
    fireEvent.change(screen.getByTestId('teacher-pin-confirm'), { target: { value: '9999' } });
    fireEvent.click(screen.getByTestId('teacher-pin-submit'));
    expect((await screen.findByTestId('teacher-pin-error')).textContent).toContain('aynı değil');
    expect(screen.queryByText('GİZLİ PANEL')).toBeNull();
    fireEvent.change(screen.getByTestId('teacher-pin-input'), { target: { value: '1234' } });
    fireEvent.change(screen.getByTestId('teacher-pin-confirm'), { target: { value: '1234' } });
    fireEvent.click(screen.getByTestId('teacher-pin-submit'));
    expect(await screen.findByText('GİZLİ PANEL')).toBeTruthy();
    await waitFor(async () => expect((await repo.getSettings()).role).toBe('sender'));
  });

  it('PIN varsa yanlış PIN reddedilir, doğru PIN açar', async () => {
    await setPin('2468');
    await boot('sender');
    render(
      <MemoryRouter>
        <TeacherGate>
          <p>PANEL</p>
        </TeacherGate>
      </MemoryRouter>,
    );
    await screen.findByTestId('teacher-gate');
    fireEvent.change(screen.getByTestId('teacher-pin-input'), { target: { value: '1111' } });
    fireEvent.click(screen.getByTestId('teacher-pin-submit'));
    expect((await screen.findByTestId('teacher-pin-error')).textContent).toContain('yanlış');
    fireEvent.change(screen.getByTestId('teacher-pin-input'), { target: { value: '2468' } });
    fireEvent.click(screen.getByTestId('teacher-pin-submit'));
    expect(await screen.findByText('PANEL')).toBeTruthy();
  });
});

describe('imza yalnızca açık öğretmen cihazında', () => {
  it('öğrenci cihazında onayla ve imzala imza atmaz, anahtar üretmez', async () => {
    await boot('student');
    render(
      <MemoryRouter>
        <EditPage />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByTestId('handoff-approve-sign'));
    await waitFor(() => expect(screen.getByText(/kilidi açın/)).toBeTruthy());
    expect((await repo.getActive())!.sig).toBeUndefined();
  });

  it('dönüş akışında onay bağlantısı öğrenci cihazında yok, açık öğretmen cihazında var', async () => {
    await boot('student');
    const { unmount } = render(
      <MemoryRouter>
        <ReturnPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText(/öğretmen kendi cihazında yapar/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Devir özetini hazırla ve onayla/ })).toBeNull();
    unmount();
    await boot('sender');
    unlockTeacher();
    render(
      <MemoryRouter>
        <ReturnPage />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole('link', { name: /Devir özetini hazırla ve onayla/ }),
    ).toBeTruthy();
  });
});
