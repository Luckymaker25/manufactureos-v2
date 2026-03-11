import { useEffect, useState } from 'react';
import { api, FinanceData } from '../lib/api';
import { fmtCurrency, fmtDate } from '../lib/format';
import { PageHeader, Btn, StatusBadge, Table, Loading, ErrorMsg, StatCard } from '../components/ui';

export default function Finance({ currency = 'Rp' }: { currency?: string }) {
  const [data, setData] = useState<FinanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'ap' | 'ar'>('ap');
  const [acting, setActing] = useState<Record<number, boolean>>({});

  const load = () => {
    setLoading(true);
    api.getFinance().then(setData).catch(e => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const markPaid = async (id: number) => {
    setActing(a => ({ ...a, [id]: true }));
    try { await api.markPaid(id, 'paid'); load(); }
    catch (e: any) { alert(e.message); }
    finally { setActing(a => ({ ...a, [id]: false })); }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorMsg msg={error} />;
  if (!data) return null;

  const current = data[tab];
  const { aging } = current;

  const rows = current.items.map((item: any) => ({
    ref: <span className="font-mono text-xs text-amber-400">{item.reference_number}</span>,
    entity: item.entity_name,
    date: <span className="text-xs">{fmtDate(item.date)}</span>,
    days: <span className={`text-xs font-semibold ${Number(item.days_outstanding) > 60 ? 'text-red-400' : Number(item.days_outstanding) > 30 ? 'text-amber-400' : 'text-zinc-400'}`}>
      {item.days_outstanding ?? 0}d
    </span>,
    total: <span className="font-semibold tabular-nums">{fmtCurrency(Number(item.total_amount), currency)}</span>,
    payment: <StatusBadge status={item.payment_status} />,
    action: item.payment_status === 'unpaid' ? (
      <Btn label="Mark Paid" onClick={() => markPaid(item.id)} size="sm" variant="primary" loading={!!acting[item.id]} />
    ) : null,
  }));

  return (
    <div>
      <PageHeader title="Finance" subtitle="Accounts Payable & Receivable" />

      {/* Tab selector */}
      <div className="flex gap-1 mb-6">
        {(['ap','ar'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-800 text-zinc-400 hover:text-white'}`}>
            {t === 'ap' ? 'Accounts Payable' : 'Accounts Receivable'}
          </button>
        ))}
      </div>

      {/* Aging summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="0–30 days" value={fmtCurrency(aging.d0, currency)} />
        <StatCard label="31–60 days" value={fmtCurrency(aging.d30, currency)} />
        <StatCard label="61–90 days" value={fmtCurrency(aging.d60, currency)} accent={aging.d60 > 0} />
        <StatCard label="90+ days" value={fmtCurrency(aging.d90, currency)} accent={aging.d90 > 0} />
      </div>

      <div className="mb-2 text-xs text-zinc-500">
        Total unpaid: <span className="text-white font-semibold">{fmtCurrency(aging.total, currency)}</span>
      </div>

      <Table
        cols={[
          { key: 'ref', label: 'Reference' },
          { key: 'entity', label: tab === 'ap' ? 'Supplier' : 'Customer' },
          { key: 'date', label: 'Date' },
          { key: 'days', label: 'Age' },
          { key: 'total', label: 'Amount', className: 'text-right' },
          { key: 'payment', label: 'Status' },
          { key: 'action', label: '' },
        ]}
        rows={rows}
      />
    </div>
  );
}
