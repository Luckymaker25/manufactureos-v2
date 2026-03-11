import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, WorkOrder, Product } from '../lib/api';
import { fmtDate, fmtNum } from '../lib/format';
import { PageHeader, Btn, StatusBadge, Table, Loading, ErrorMsg, Modal, Input, Select } from '../components/ui';

export default function Production() {
  const [wos, setWos] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [acting, setActing] = useState<Record<number, boolean>>({});

  const load = () => {
    setLoading(true);
    api.getWorkOrders().then(setWos).catch(e => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const advance = async (wo: WorkOrder) => {
    const next: Record<string, string> = { Pending: 'Approved', Approved: 'WIP', WIP: 'Completed' };
    if (!next[wo.status]) return;
    setActing(a => ({ ...a, [wo.id]: true }));
    try { await api.updateWorkOrderStatus(wo.id, next[wo.status]); load(); }
    catch (e: any) { alert(e.message); }
    finally { setActing(a => ({ ...a, [wo.id]: false })); }
  };

  const rows = wos.map(wo => ({
    batch: <span className="font-mono text-xs text-amber-400">{wo.batch_id}</span>,
    product: <span className="text-sm font-medium">{wo.product_name}</span>,
    source: <span className="text-xs text-zinc-500">{wo.source_type}</span>,
    target: <span className="tabular-nums">{fmtNum(Number(wo.target_qty))} {wo.unit}</span>,
    good: wo.status === 'Completed' ? <span className="text-emerald-400 tabular-nums">{fmtNum(Number(wo.good_qty))}</span> : <span className="text-zinc-600">—</span>,
    status: <StatusBadge status={wo.status} />,
    date: <span className="text-xs text-zinc-500">{fmtDate(wo.date)}</span>,
    action: wo.status !== 'Completed' ? (
      <Btn
        label={{ Pending: 'Approve', Approved: 'Start WIP', WIP: 'Complete' }[wo.status] ?? ''}
        onClick={() => advance(wo)} size="sm"
        variant={wo.status === 'WIP' ? 'primary' : 'secondary'}
        loading={!!acting[wo.id]}
      />
    ) : <span className="text-xs text-zinc-600">Done</span>,
  }));

  return (
    <div>
      <PageHeader
        title="Production"
        subtitle={`${wos.filter(w => w.status !== 'Completed').length} active work orders`}
        action={<Btn label="New Work Order" icon={<Plus size={13} />} onClick={() => setShowForm(true)} variant="primary" />}
      />
      {loading ? <Loading /> : error ? <ErrorMsg msg={error} /> : (
        <Table
          cols={[
            { key: 'batch', label: 'Batch ID' },
            { key: 'product', label: 'Product' },
            { key: 'source', label: 'Source' },
            { key: 'target', label: 'Target Qty' },
            { key: 'good', label: 'Good Qty' },
            { key: 'status', label: 'Status' },
            { key: 'date', label: 'Date' },
            { key: 'action', label: '' },
          ]}
          rows={rows}
        />
      )}
      {showForm && <WOForm onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

function WOForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [fgId, setFgId] = useState('');
  const [sourceType, setSourceType] = useState<'Sales' | 'Restock'>('Restock');
  const [targetQty, setTargetQty] = useState('1');
  const [refNo, setRefNo] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getProducts().then(p => {
      const fg = p.filter(x => x.type === 'finished');
      setProducts(fg);
      if (fg.length) setFgId(String(fg[0].id));
    });
  }, []);

  const save = async () => {
    if (!fgId) { setError('Select a finished good'); return; }
    setSaving(true); setError('');
    try {
      await api.createWorkOrder({ source_type: sourceType, reference_no: refNo || `WO-${Date.now()}`, finished_good_id: Number(fgId), target_qty: Number(targetQty) });
      onSaved();
    } catch (e: any) { setError(e.message); }
    finally { setSaving(false); }
  };

  return (
    <Modal title="New Work Order" onClose={onClose}>
      <div className="space-y-3">
        <Select label="Finished Good" value={fgId} onChange={setFgId} required
          options={products.map(p => ({ value: String(p.id), label: `${p.sku} · ${p.name}` }))} />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Source Type" value={sourceType} onChange={v => setSourceType(v as any)}
            options={[{ value: 'Restock', label: 'Restock' }, { value: 'Sales', label: 'Sales Order' }]} />
          <Input label="Target Qty" value={targetQty} onChange={setTargetQty} type="number" required />
        </div>
        <Input label="Reference No (optional)" value={refNo} onChange={setRefNo} placeholder="e.g. INV-2026-001" />
        {error && <p className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded px-3 py-2">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Btn label="Cancel" onClick={onClose} variant="ghost" />
          <Btn label={saving ? 'Creating…' : 'Create Work Order'} onClick={save} variant="primary" loading={saving} />
        </div>
      </div>
    </Modal>
  );
}
