import { describe, it, expect } from 'vitest';
import { csvCell, formatRupiah, parseDateRangeJakarta, sanitizeMetadata, slugify } from '../utils/helpers.js';

describe('Server utility helpers', () => {
  it('sanitizes secrets and passwords out of audit metadata', () => {
    const clean = sanitizeMetadata({
      username: 'admin',
      password: 'secret value',
      nested: { authToken: 'abc123', action: 'ok' },
    });
    expect(clean.username).toBe('admin');
    expect(clean.password).toBe('[REDACTED]');
    expect(clean.nested.authToken).toBe('[REDACTED]');
    expect(clean.nested.action).toBe('ok');
  });

  it('neutralizes CSV formula injection prefixes', () => {
    expect(csvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(csvCell('+cmd')).toBe("'+cmd");
    expect(csvCell('Normal, Text')).toBe('"Normal, Text"');
  });

  it('formats IDR values and slugs correctly', () => {
    expect(formatRupiah(280000)).toBe('Rp 280,000');
    expect(slugify('Beauty and Personal Care')).toBe('beauty-and-personal-care');
  });

  it('parses Asia/Jakarta reporting date windows', () => {
    const r = parseDateRangeJakarta('last7');
    expect(r.label).toBe('Last 7 Days');
    expect(r.endDate.getTime()).toBeGreaterThan(r.startDate.getTime());
  });
});
