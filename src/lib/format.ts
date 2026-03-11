export function fmtCurrency(amount: number, currency = 'Rp'): string {
  return `${currency} ${Number(amount).toLocaleString('id-ID')}`;
}

export function fmtDate(date: string): string {
  return new Date(date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fmtNum(n: number): string {
  return Number(n).toLocaleString('id-ID');
}

export function stockStatus(stock: number, min: number): 'critical' | 'low' | 'ok' {
  if (stock <= 0) return 'critical';
  if (stock < min) return 'low';
  return 'ok';
}
