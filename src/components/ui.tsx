import { useState, ReactNode } from 'react';
import { X, Loader2 } from 'lucide-react';
import type { EntityFormData } from '../lib/api';

// ─── Modal ───────────────────────────────────────────────────────────────────
interface ModalProps { title: string; onClose: () => void; children: ReactNode; size?: 'sm' | 'md' | 'lg'; }
export function Modal({ title, onClose, children, size = 'md' }: ModalProps) {
  const w = size === 'sm' ? 'max-w-sm' : size === 'lg' ? 'max-w-2xl' : 'max-w-lg';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className={`w-full ${w} bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <h2 className="text-sm font-semibold text-zinc-100 tracking-wide uppercase">{title}</h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors"><X size={16} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// ─── Badge ───────────────────────────────────────────────────────────────────
type BadgeVariant = 'green' | 'red' | 'yellow' | 'blue' | 'zinc' | 'amber';
const badgeStyles: Record<BadgeVariant, string> = {
  green:  'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  red:    'bg-red-500/15 text-red-400 border-red-500/30',
  yellow: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  blue:   'bg-blue-500/15 text-blue-400 border-blue-500/30',
  zinc:   'bg-zinc-700/50 text-zinc-400 border-zinc-600/30',
  amber:  'bg-amber-400/15 text-amber-400 border-amber-400/30',
};
export function Badge({ label, variant = 'zinc' }: { label: string; variant?: BadgeVariant }) {
  return <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badgeStyles[variant]}`}>{label}</span>;
}

// ─── Status Badge helpers ─────────────────────────────────────────────────────
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, BadgeVariant> = {
    completed: 'green', pending: 'yellow', paid: 'green', unpaid: 'red',
    Completed: 'green', Approved: 'blue', WIP: 'amber', Pending: 'zinc',
    ordered: 'green', low: 'yellow', critical: 'red', ok: 'green',
  };
  return <Badge label={status} variant={map[status] ?? 'zinc'} />;
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
export function StatCard({ label, value, sub, accent = false }: { label: string; value: string | number; sub?: string; accent?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${accent ? 'bg-amber-400/10 border-amber-400/30' : 'bg-zinc-900 border-zinc-800'}`}>
      <div className="text-xs text-zinc-500 uppercase tracking-widest mb-1">{label}</div>
      <div className={`text-2xl font-bold tabular-nums ${accent ? 'text-amber-400' : 'text-white'}`}>{value}</div>
      {sub && <div className="text-xs text-zinc-500 mt-1">{sub}</div>}
    </div>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-lg font-bold text-white tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-zinc-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0 ml-4">{action}</div>}
    </div>
  );
}

// ─── Button ───────────────────────────────────────────────────────────────────
type BtnVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
const btnStyles: Record<BtnVariant, string> = {
  primary:   'bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold',
  secondary: 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700',
  danger:    'bg-red-600 hover:bg-red-500 text-white',
  ghost:     'text-zinc-400 hover:text-white hover:bg-zinc-800',
};
export function Btn({ label, onClick, variant = 'secondary', disabled, loading, icon, size = 'md' }:
  { label: string; onClick?: () => void; variant?: BtnVariant; disabled?: boolean; loading?: boolean; icon?: ReactNode; size?: 'sm' | 'md' }) {
  const sz = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm';
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex items-center gap-1.5 rounded-lg transition-colors ${sz} ${btnStyles[variant]} disabled:opacity-40 disabled:cursor-not-allowed`}
    >
      {loading ? <Loader2 size={13} className="animate-spin" /> : icon}
      {label}
    </button>
  );
}

// ─── Input ────────────────────────────────────────────────────────────────────
export function Input({ label, value, onChange, type = 'text', placeholder, required }: {
  label: string; value: string | number; onChange: (v: string) => void;
  type?: string; placeholder?: string; required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-xs text-zinc-400 uppercase tracking-wider mb-1 block">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </span>
      <input
        type={type} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder} required={required}
        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/30 transition-colors"
      />
    </label>
  );
}

export function Select({ label, value, onChange, options, required }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-xs text-zinc-400 uppercase tracking-wider mb-1 block">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </span>
      <select
        value={value} onChange={e => onChange(e.target.value)}
        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-amber-400 transition-colors"
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function Textarea({ label, value, onChange, rows = 3 }: {
  label: string; value: string; onChange: (v: string) => void; rows?: number;
}) {
  return (
    <label className="block">
      <span className="text-xs text-zinc-400 uppercase tracking-wider mb-1 block">{label}</span>
      <textarea
        value={value} onChange={e => onChange(e.target.value)} rows={rows}
        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition-colors resize-none"
      />
    </label>
  );
}

// ─── Entity Form (Supplier / Customer) ───────────────────────────────────────
export function EntityForm({ title, initial, nameLabel = 'Name', onSubmit, onClose }: {
  title: string; initial?: Partial<EntityFormData>; nameLabel?: string;
  onSubmit: (d: EntityFormData) => Promise<void>; onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [contact, setContact] = useState(initial?.contact ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (!name.trim()) { setError(`${nameLabel} is required`); return; }
    setLoading(true); setError('');
    try { await onSubmit({ name: name.trim(), contact, email, address }); }
    catch (e: any) { setError(e.message ?? 'Error saving'); }
    finally { setLoading(false); }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-3">
        <Input label={nameLabel} value={name} onChange={setName} required />
        <Input label="Contact Person" value={contact} onChange={setContact} />
        <Input label="Email" value={email} onChange={setEmail} type="email" />
        <Textarea label="Address" value={address} onChange={setAddress} rows={2} />
        {error && <p className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded px-3 py-2">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Btn label="Cancel" onClick={onClose} variant="ghost" />
          <Btn label={loading ? 'Saving…' : 'Save'} onClick={save} variant="primary" loading={loading} />
        </div>
      </div>
    </Modal>
  );
}

// ─── Table ────────────────────────────────────────────────────────────────────
export function Table({ cols, rows }: {
  cols: { key: string; label: string; className?: string }[];
  rows: Record<string, ReactNode>[];
}) {
  if (!rows.length) return <div className="text-center py-12 text-zinc-600 text-sm">No data</div>;
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-800">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-800">
            {cols.map(c => (
              <th key={c.key} className={`text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-widest whitespace-nowrap ${c.className ?? ''}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors last:border-0">
              {cols.map(c => (
                <td key={c.key} className={`px-4 py-3 text-zinc-300 ${c.className ?? ''}`}>{row[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Loading / Error states ───────────────────────────────────────────────────
export function Loading() {
  return (
    <div className="flex items-center justify-center py-20">
      <Loader2 size={24} className="animate-spin text-amber-400" />
    </div>
  );
}

export function ErrorMsg({ msg }: { msg: string }) {
  return (
    <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
      {msg}
    </div>
  );
}
