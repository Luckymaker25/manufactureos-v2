import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, Order, OrderItem, Supplier, Customer, Product } from '../lib/api';
import { fmtCurrency, fmtDate } from '../lib/format';
import { PageHeader, Btn, StatusBadge, Table, Loading, ErrorMsg, Modal, Input, Select, Textarea } from '../components/ui';

interface Props { mode: 'purchasing' | 'sales'; currency?: string; }

export default function Orders({ mode, currency = 'Rp' }: Props) {
  const isPO = mode === 'purchasing';
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [acting, setActing] = useState<Record<number, boolean>>({});

  const load = () => {
    setLoading(true);
    api.getOrders({ type: isPO ? 'purchase' : 'sales' })
      .then(setOrders).catch(e => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(load, [mode]);

  const receive = async (id: number) => {
    setActing(a => ({ ...a, [id]: true }));
    try { await api.receiveOrder(id); load(); }
    catch (e: any) { alert(e.message); }
    finally { setActing(a => ({ ...a, [id]: false })); }
  };

  const markPaid = async (id: number) => {
    setActing(a => ({ ...a, [id]: true }));
    try { await api.markPaid(id, 'paid'); load(); }
    catch (e: any) { alert(e.message); }
    finally { setActing(a => ({ ...a, [id]: false })); }
  };

  const rows = orders.map(o => {
    const total = o.items.reduce((s, i) => s + Number(i.quantity) * Number(i.price ?? 0), 0);
    return {
      ref: <span className="font-mono text-xs text-amber-400">{o.reference_number}</span>,
      entity: <span className="text-sm">{o.entity_name ?? '—'}</span>,
      date: <span className="text-xs text-zinc-400">{fmtDate(o.date)}</span>,
      items: <span className="text-xs text-zinc-400">{o.items.length} item(s)</span>,
      total: <span className="font-semibold tabular-nums">{fmtCurrency(total, currency)}</span>,
      status: <StatusBadge status={o.status} />,
      payment: <StatusBadge status={o.payment_status} />,
      actions: (
        <div className="flex gap-1">
          {isPO && o.status === 'pending' && (
            <Btn label="Receive" onClick={() => receive(o.id)} size="sm" variant="secondary" loading={!!acting[o.id]} />
          )}
          {o.status === 'completed' && o.payment_status === 'unpaid' && (
            <Btn label="Mark Paid" onClick={() => markPaid(o.id)} size="sm" variant="primary" loading={!!acting[o.id]} />
          )}
        </div>
      ),
    };
  });

  return (
    <div>
      <PageHeader
        title={isPO ? 'Purchasing' : 'Sales'}
        subtitle={`${orders.length} orders`}
        action={<Btn label={isPO ? 'New PO' : 'New SO'} icon={<Plus size={13} />} onClick={() => setShowForm(true)} variant="primary" />}
      />
      {loading ? <Loading /> : error ? <ErrorMsg msg={error} /> : (
        <Table
          cols={[
            { key: 'ref', label: 'Reference' },
            { key: 'entity', label: isPO ? 'Supplier' : 'Customer' },
            { key: 'date', label: 'Date' },
            { key: 'items', label: 'Items' },
            { key: 'total', label: 'Total', className: 'text-right' },
            { key: 'status', label: 'Status' },
            { key: 'payment', label: 'Payment' },
            { key: 'actions', label: '' },
          ]}
          rows={rows}
        />
      )}
      {showForm && <OrderForm mode={mode} currency={currency} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

function OrderForm({ mode, currency, onClose, onSaved }: { mode: string; currency: string; onClose: () => void; onSaved: () => void }) {
  const isPO = mode === 'purchasing';
  const [entities, setEntities] = useState<(Supplier | Customer)[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [entityId, setEntityId] = useState('');
  const [items, setItems] = useState([{ product_id: '', quantity: '1', price: '0' }]);
  const [notes, setNotes] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([isPO ? api.getSuppliers() : api.getCustomers(), api.getProducts()]).then(([e, p]) => {
      setEntities(e);
      setProducts(p);
      if (e.length) setEntityId(String(e[0].id));
      if (p.length) setItems([{ product_id: String(p[0].id), quantity: '1', price: String(Number(p[0].cost_price) || 0) }]);
    });
  }, []);

  const addItem = () => setItems(prev => [...prev, { product_id: products[0]?.id ? String(products[0].id) : '', quantity: '1', price: '0' }]);
  const removeItem = (i: number) => setItems(prev => prev.filter((_, idx) => idx !== i));
  const updateItem = (i: number, key: string, val: string) => setItems(prev => prev.map((item, idx) => idx === i ? { ...item, [key]: val } : item));

  const total = items.reduce((s, i) => s + (Number(i.quantity) * Number(i.price)), 0);

  const save = async () => {
    if (!entityId || !items.length) { setError('Select entity and add at least one item'); return; }
    setSaving(true); setError('');
    try {
      await api.createOrder({
        type: isPO ? 'purchase' : 'sales',
        entity_id: Number(entityId),
        items: items.map(i => ({ product_id: Number(i.product_id), quantity: Number(i.quantity), price: Number(i.price) })),
        notes, due_date: dueDate || undefined,
      });
      onSaved();
    } catch (e: any) { setError(e.message); }
    finally { setSaving(false); }
  };

  return (
    <Modal title={isPO ? 'New Purchase Order' : 'New Sales Order'} onClose={onClose} size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Select
            label={isPO ? 'Supplier' : 'Customer'}
            value={entityId}
            onChange={setEntityId}
            options={entities.map(e => ({ value: String(e.id), label: e.name }))}
            required
          />
          <Input label="Due Date" value={dueDate} onChange={setDueDate} type="date" />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-400 uppercase tracking-wider">Line Items</span>
            <Btn label="Add Item" onClick={addItem} size="sm" variant="ghost" />
          </div>
          <div className="space-y-2">
            {items.map((item, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-5">
                  <Select label="" value={item.product_id} onChange={v => updateItem(i, 'product_id', v)}
                    options={products.map(p => ({ value: String(p.id), label: `${p.sku} · ${p.name}` }))} />
                </div>
                <div className="col-span-3">
                  <Input label="" value={item.quantity} onChange={v => updateItem(i, 'quantity', v)} type="number" placeholder="Qty" />
                </div>
                <div className="col-span-3">
                  <Input label="" value={item.price} onChange={v => updateItem(i, 'price', v)} type="number" placeholder="Price" />
                </div>
                <div className="col-span-1">
                  {items.length > 1 && (
                    <button onClick={() => removeItem(i)} className="w-full py-2 text-zinc-600 hover:text-red-400 text-xs transition-colors">✕</button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end mt-3 text-sm font-semibold text-amber-400">
            Total: {fmtCurrency(total, currency)}
          </div>
        </div>

        <Textarea label="Notes" value={notes} onChange={setNotes} rows={2} />

        {error && <p className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded px-3 py-2">{error}</p>}
        <div className="flex justify-end gap-2">
          <Btn label="Cancel" onClick={onClose} variant="ghost" />
          <Btn label={saving ? 'Saving…' : `Create ${isPO ? 'PO' : 'SO'}`} onClick={save} variant="primary" loading={saving} />
        </div>
      </div>
    </Modal>
  );
}
