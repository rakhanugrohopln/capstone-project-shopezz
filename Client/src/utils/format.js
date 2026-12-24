export function formatRupiah(amount) {
  const value = Math.round(Number(amount || 0));
  return `Rp ${value.toLocaleString('en-US')}`;
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(dateInput) {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function paymentMethodLabel(method) {
  switch (method) {
    case 'cod':
      return 'Cash on Delivery';
    case 'bank_transfer_simulated':
      return 'Simulated Bank Transfer';
    case 'digital_wallet_simulated':
      return 'Simulated Digital Wallet';
    default:
      return method || '-';
  }
}

export function paymentStatusLabel(status) {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'paid':
      return 'Paid';
    case 'failed':
      return 'Failed';
    case 'refunded':
      return 'Refunded';
    default:
      return status || '-';
  }
}

export function orderStatusTone(status) {
  switch (status) {
    case 'Delivered':
      return 'green';
    case 'Shipped':
    case 'Out for Delivery':
      return 'blue';
    case 'Confirmed':
    case 'Processing':
    case 'Packed':
      return 'indigo';
    case 'Pending':
      return 'amber';
    case 'Cancelled':
    case 'Returned':
      return 'red';
    default:
      return 'slate';
  }
}
