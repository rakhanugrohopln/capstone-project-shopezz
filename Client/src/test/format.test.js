import { describe, it, expect } from 'vitest';
import { formatRupiah, paymentMethodLabel, orderStatusTone } from '../utils/format.js';

describe('ShopEZ formatting utilities', () => {
  it('formats Indonesian Rupiah cleanly without decimals', () => {
    expect(formatRupiah(150000)).toBe('Rp 150,000');
    expect(formatRupiah(350000)).toBe('Rp 350,000');
    expect(formatRupiah(1250000)).toBe('Rp 1,250,000');
    expect(formatRupiah(12500000)).toBe('Rp 12,500,000');
  });

  it('clearly labels simulated payment methods', () => {
    expect(paymentMethodLabel('bank_transfer_simulated')).toContain('Simulated');
    expect(paymentMethodLabel('digital_wallet_simulated')).toContain('Simulated');
    expect(paymentMethodLabel('cod')).toBe('Cash on Delivery');
  });

  it('maps order statuses to consistent badge tones', () => {
    expect(orderStatusTone('Delivered')).toBe('green');
    expect(orderStatusTone('Pending')).toBe('amber');
    expect(orderStatusTone('Cancelled')).toBe('red');
  });
});
