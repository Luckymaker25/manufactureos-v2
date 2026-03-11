import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';
import { api, DashboardData } from '../lib/api';
import { fmtCurrency, fmtDate, fmtNum } from '../lib/format';
import { StatCard, Loading, ErrorMsg, StatusBadge } from '../components/ui';

export default function Dashboard({ currency = 'Rp' }: { currency?: string }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getDashboard().then(setData).catch(e => setError(e.message));
  }, []);

  if (error) return <ErrorMsg msg={error} />;
  if (!data) return <Loading />;

  const { stats, recent, stockChart } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-white">Dashboard</h1>
        <p className="text-sm text-zinc-500">Overview · {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Products" value={stats.products} sub={stats.lowStock > 0 ? `${stats.lowStock} low stock` : 'All OK'} accent={stats.lowStock > 0} />
        <StatCard label="Suppliers" value={stats.suppliers} />
        <StatCard label="Customers" value={stats.customers} />
        <StatCard label="Active WO" value={stats.activeWO} sub={`${stats.pendingPO} pending PO`} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown size={14} className="text-red-400" />
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">Accounts Payable</span>
          </div>
          <div className="text-2xl font-bold text-red-400">{fmtCurrency(stats.ap, currency)}</div>
          <div className="text-xs text-zinc-600 mt-1">Unpaid purchase orders</div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={14} className="text-emerald-400" />
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">Accounts Receivable</span>
          </div>
          <div className="text-2xl font-bold text-emerald-400">{fmtCurrency(stats.ar, currency)}</div>
          <div className="text-xs text-zinc-600 mt-1">Unpaid sales orders</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stock levels */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={14} className="text-amber-400" />
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">Stock Levels</span>
          </div>
          <div className="space-y-2.5">
            {stockChart.map(item => {
              const pct = Math.min(100, item.min_stock > 0 ? (Number(item.stock) / Number(item.min_stock)) * 100 : 100);
              const color = pct <= 0 ? 'bg-red-500' : pct < 100 ? 'bg-amber-400' : 'bg-emerald-500';
              return (
                <div key={item.sku}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-zinc-300 truncate">{item.name}</span>
                    <span className="text-zinc-500 ml-2 flex-shrink-0">{fmtNum(Number(item.stock))} / {fmtNum(Number(item.min_stock))} {item.unit}</span>
                  </div>
                  <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent transactions */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="text-xs font-semibold text-zinc-400 uppercase tracking-widest mb-4">Recent Transactions</div>
          <div className="space-y-2">
            {recent.map(tx => (
              <div key={tx.id} className="flex items-center justify-between py-1.5 border-b border-zinc-800/50 last:border-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${tx.type === 'in' || tx.type === 'production' ? 'bg-emerald-400' : 'bg-red-400'}`} />
                  <div className="min-w-0">
                    <div className="text-xs text-zinc-300 truncate">{tx.product_name}</div>
                    <div className="text-[10px] text-zinc-600">{tx.category} · {fmtDate(tx.date)}</div>
                  </div>
                </div>
                <div className={`text-xs font-semibold flex-shrink-0 ml-2 ${tx.type === 'out' ? 'text-red-400' : 'text-emerald-400'}`}>
                  {tx.type === 'out' ? '−' : '+'}{fmtNum(Number(tx.quantity))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
