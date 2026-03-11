import { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { api, Product } from '../lib/api';
import { fmtCurrency, fmtNum, stockStatus } from '../lib/format';
import { PageHeader, Btn, Badge, Table, Loading, ErrorMsg, Modal, Input, Select, Textarea } from '../components/ui';

export default function Inventory({ currency = 'Rp' }: { currency?: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'raw' | 'finished'>('all');
  const [modal, setModal] = useState(false);

  const load = () => { setLoading(true); api.getProducts().then(setProducts).catch(e => setError(e.message)).finally(() => setLoading(false)); };
  useEffect(load, []);

  const filtered = products.filter(p =>
    (typeFilter === 'all' || p.type === typeFilter) &&
    (p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()))
  );

  const rows = filtered.map(p => {
    const st = stockStatus(Number(p.stock), Number(p.min_stock));
    return {
      sku: <span className="font-mono text-xs text-zinc-400">{p.sku}</span>,
      name: <span className="font-medium text-zinc-200">{p.name}</span>,
      type: <Badge label={p.type} variant={p.type === 'raw' ? 'blue' : 'amber'} />,
      stock: (
        <div className="flex items-center gap-2">
          <span className={`font-bold tabular-nums ${st === 'critical' ? 'text-red-400' : st === 'low' ? 'text-amber-400' : 'text-zinc-200'}`}>
            {fmtNum(Number(p.stock))}
          </span>
          <span className="text-zinc-600 text-xs">{p.unit}</span>
          {st !== 'ok' && <Badge label={st} variant={st === 'critical' ? 'red' : 'yellow'} />}
        </div>
      ),
      min: <span className="text-zinc-500 text-xs tabular-nums">{fmtNum(Number(p.min_stock))} {p.unit}</span>,
      cost: <span className="text-zinc-400 text-xs tabular-nums">{fmtCurrency(Number(p.cost_price), currency)}</span>,
    };
  });

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle={`${products.length} products · ${products.filter(p => stockStatus(Number(p.stock), Number(p.min_stock)) !== 'ok').length} need attention`}
        action={<Btn label="Add Product" icon={<Plus size={13} />} onClick={() => setModal(true)} variant="primary" />}
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search name or SKU…"
            className="w-full pl-9 pr-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition-colors"
          />
        </div>
        <div className="flex gap-1">
          {(['all','raw','finished'] as const).map(t => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${typeFilter === t ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-800 text-zinc-400 hover:text-white'}`}>
              {t === 'all' ? 'All' : t === 'raw' ? 'Raw Materials' : 'Finished Goods'}
            </button>
          ))}
        </div>
      </div>

      {loading ? <Loading /> : error ? <ErrorMsg msg={error} /> : (
        <Table
          cols={[
            { key: 'sku', label: 'SKU' },
            { key: 'name', label: 'Product' },
            { key: 'type', label: 'Type' },
            { key: 'stock', label: 'Stock' },
            { key: 'min', label: 'Min Stock' },
            { key: 'cost', label: 'Cost Price' },
          ]}
          rows={rows}
        />
      )}

      {modal && <AddProductModal suppliers={[]} onClose={() => setModal(false)} onSaved={() => { setModal(false); load(); }} />}
    </div>
  );
}

function AddProductModal({ onClose, onSaved }: { suppliers: any[]; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [type, setType] = useState<'raw' | 'finished'>('raw');
  const [stock, setStock] = useState('0');
  const [unit, setUnit] = useState('pcs');
  const [minStock, setMinStock] = useState('0');
  const [costPrice, setCostPrice] = useState('0');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (!name.trim() || !sku.trim()) { setError('Name and SKU are required'); return; }
    setLoading(true); setError('');
    try {
      await api.addProduct({ name, sku, type, stock: Number(stock), unit, min_stock: Number(minStock), cost_price: Number(costPrice) });
      onSaved();
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <Modal title="Add Product" onClose={onClose}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Input label="Product Name" value={name} onChange={setName} required />
          <Input label="SKU" value={sku} onChange={setSku} required />
        </div>
        <Select label="Type" value={type} onChange={v => setType(v as any)} options={[{ value: 'raw', label: 'Raw Material' }, { value: 'finished', label: 'Finished Good' }]} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Initial Stock" value={stock} onChange={setStock} type="number" />
          <Input label="Unit" value={unit} onChange={setUnit} placeholder="pcs, kg, m…" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Min Stock" value={minStock} onChange={setMinStock} type="number" />
          <Input label="Cost Price" value={costPrice} onChange={setCostPrice} type="number" />
        </div>
        {error && <p className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded px-3 py-2">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Btn label="Cancel" onClick={onClose} variant="ghost" />
          <Btn label="Save Product" onClick={save} variant="primary" loading={loading} />
        </div>
      </div>
    </Modal>
  );
}
