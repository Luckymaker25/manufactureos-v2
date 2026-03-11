import { useState, useEffect } from 'react';
import Layout, { Page } from './components/Layout';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Entities from './pages/Entities';
import Orders from './pages/Orders';
import Production from './pages/Production';
import Finance from './pages/Finance';
import Settings from './pages/Settings';
import { api, Settings as SettingsType } from './lib/api';

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [lowStockCount, setLowStockCount] = useState(0);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => {});
    api.getDashboard().then(d => setLowStockCount(d.stats.lowStock)).catch(() => {});
  }, []);

  const currency = settings?.currency ?? 'Rp';
  const companyName = settings?.company_name ?? 'ManufactureOS';

  return (
    <Layout page={page} onNavigate={setPage} lowStockCount={lowStockCount} companyName={companyName}>
      {page === 'dashboard'  && <Dashboard currency={currency} />}
      {page === 'inventory'  && <Inventory currency={currency} />}
      {page === 'suppliers'  && <Entities mode="suppliers" currency={currency} />}
      {page === 'customers'  && <Entities mode="customers" currency={currency} />}
      {page === 'purchasing' && <Orders mode="purchasing" currency={currency} />}
      {page === 'sales'      && <Orders mode="sales" currency={currency} />}
      {page === 'production' && <Production />}
      {page === 'finance'    && <Finance currency={currency} />}
      {page === 'settings'   && <Settings onSettingsChange={s => { setSettings(s); }} />}
    </Layout>
  );
}
