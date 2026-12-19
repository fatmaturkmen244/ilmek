import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { VerifyStatus } from '@ilmek/shared';
import { VerifyBanner } from './VerifyBanner';
import { POST_SIGN_PROGRESS_TEXT } from './labels';

const CASES: [VerifyStatus, string, string][] = [
  ['signed_valid', 'Öğretmen onaylı, imza geçerli', 'ok'],
  ['unsigned', 'İmzasız', 'neutral'],
  ['draft_unapproved', 'YZ taslağı, onaysız', 'warn'],
  ['signature_invalid', 'İmza geçersiz', 'danger'],
];

afterEach(cleanup);

describe('VerifyBanner', () => {
  it.each(CASES)('%s durumunu başlıkla gösterir', (status, title) => {
    render(<VerifyBanner status={status} />);
    expect(screen.getByRole('status').getAttribute('data-status')).toBe(status);
    expect(screen.getByText(title)).toBeTruthy();
  });

  it('geçerli imzada demo imza notunu gösterir', () => {
    render(<VerifyBanner status="signed_valid" />);
    expect(screen.getByText(/hackathon demo imzasıdır/)).toBeTruthy();
  });

  it('imza sonrası ilerleme notu yalnızca geçerli imzada çıkar', () => {
    const { rerender } = render(<VerifyBanner status="signed_valid" hasPostSignProgress />);
    expect(screen.getByText(POST_SIGN_PROGRESS_TEXT)).toBeTruthy();
    rerender(<VerifyBanner status="signed_valid" />);
    expect(screen.queryByText(POST_SIGN_PROGRESS_TEXT)).toBeNull();
    rerender(<VerifyBanner status="signature_invalid" hasPostSignProgress />);
    expect(screen.queryByText(POST_SIGN_PROGRESS_TEXT)).toBeNull();
  });
});
