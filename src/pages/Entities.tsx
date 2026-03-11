import { useEffect, useState } from 'react';
import { Plus, History, Edit2, Mail, Phone, MapPin } from 'lucide-react';
import { api, Supplier, Customer, EntityFormData, TxHistory } from '../lib/api';
import { fmtCurrency, fmtDate } from '../lib/format';
import { PageHeader, Btn, EntityForm, Modal, Table, Loading, ErrorMsg } from '../components/ui';

type Entity = (Supplier | Customer) & { history?: TxHistory[] };

interface Props {
  mode: 'suppliers' | 'customers';
  currency?: string;
}

export default function Entities({ mode, currency = 'Rp' }: Props) {
  const isSupplier = mode === 'suppliers';
  const [entities, setEntities] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formTarget, setFormTarget] = useState<Entity | null | 'new'>(null);
  const [histTarget, setHistTarget] = useState<Entity | null>(null);
  const [histData, setHistData] = useState<TxHistory[]>([]);
  const [histLoading, setHistLoading] = useState(false);

  const load = () => {
    setLoading(true);
    const fn = isSupplier ? api.getSuppliers() : api.getCustomers();
    fn.then(setEntities).catch(e => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(load, [mode]);

  const openHistory = async (e: Entity) => {
    setHistTarget(e);
    setHistLoading(true);
    setHistData([]);
    try {
      const full = isSupplier ? await api.getSupplier(e.id) : await api.getCustomer(e.id);
      setHistData(full.history ?? []);
    } catch { /* ignore */ }
    finally { setHistLoading(false); }
  };

  const handleSubmit = async (data: EntityFormData) => {
    if (formTarget && formTarget !== 'new') {
      isSupplier ? await api.updateSupplier(formTarget.id, data) : await api.updateCustomer(formTarget.id, data);
    } else {
      isSupplier ? await api.addSupplier(data) : await api.addCustomer(data);
    }
    setFormTarget(null);
    load();
  };

  if (loading) return <Loading />;
  if (error) return <ErrorMsg msg={error} />;

  return (
    <div>
      <PageHeader
        title={isSupplier ? 'Suppliers' : 'Customers'}
        subtitle={`${entities.length} ${isSupplier ? 'suppliers' : 'customers'}`}
        action={<Btn label={`Add ${isSupplier ? 'Supplier' : 'Customer'}`} icon={<Plus size={13} />} onClick={() => setFormTarget('new')} variant="primary" />}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {entities.map(e => (
          <div key={e.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 hover:border-zinc-700 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-semibold text-zinc-100 text-sm">{e.name}</h3>
                <p className="text-xs text-zinc-500 mt-0.5">{e.contact}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => openHistory(e)} className="p-1.5 rounded text-zinc-500 hover:text-amber-400 hover:bg-zinc-800 transition-colors" title="History">
                  <History size={13} />
                </button>
                <button onClick={() => setFormTarget(e)} className="p-1.5 rounded text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors" title="Edit">
                  <Edit2 size={13} />
                </button>
              </div>
            </div>
            <div className="space-y-1">
              {e.email && (
                <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <Mail size={11} />
                  <span className="truncate">{e.email}</span>
                </div>
              )}
              {e.address && (
                <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <MapPin size={11} />
                  <span className="truncate">{e.address}</span>
                </div>
              )}
            </div>
            {isSupplier && (e as Supplier).products && (e as Supplier).products!.length > 0 && (
              <div className="mt-3 pt-3 border-t border-zinc-800">
                <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1.5">Supplies</div>
                <div className="flex flex-wrap gap-1">
                  {(e as Supplier).products!.slice(0, 3).map(p => (
                    <span key={p.id} className="text-[10px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded">{p.sku}</span>
                  ))}
                  {(e as Supplier).products!.length > 3 && (
                    <span className="text-[10px] text-zinc-600">+{(e as Supplier).products!.length - 3} more</span>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Form modal */}
      {formTarget !== null && (
        <EntityForm
          title={formTarget === 'new' ? `Add ${isSupplier ? 'Supplier' : 'Customer'}` : `Edit ${formTarget.name}`}
          nameLabel={isSupplier ? 'Company Name' : 'Customer Name'}
          initial={formTarget !== 'new' ? formTarget : undefined}
          onSubmit={handleSubmit}
          onClose={() => setFormTarget(null)}
        />
      )}

      {/* History modal */}
      {histTarget && (
        <Modal title={`Transaction History · ${histTarget.name}`} onClose={() => setHistTarget(null)} size="lg">
          {histLoading ? <Loading /> : histData.length === 0 ? (
            <p className="text-sm text-zinc-500 text-center py-8">No transactions found</p>
          ) : (
            <Table
              cols={[
                { key: 'ref', label: 'Reference' },
                { key: 'date', label: 'Date' },
                { key: 'product', label: 'Product' },
                { key: 'qty', label: 'Qty', className: 'text-right' },
                { key: 'price', label: 'Price', className: 'text-right' },
                { key: 'total', label: 'Total', className: 'text-right' },
              ]}
              rows={histData.map(h => ({
                ref: <span className="font-mono text-xs text-amber-400">{h.po_number}</span>,
                date: <span className="text-xs">{fmtDate(h.date)}</span>,
                product: h.product_name,
                qty: <span className="text-right block">{Number(h.quantity)}</span>,
                price: <span className="text-right block">{fmtCurrency(Number(h.price), currency)}</span>,
                total: <span className="text-right block font-semibold">{fmtCurrency(Number(h.total), currency)}</span>,
              }))}
            />
          )}
        </Modal>
      )}
    </div>
  );
}
