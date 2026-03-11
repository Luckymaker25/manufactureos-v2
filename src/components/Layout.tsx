import { useState } from 'react';
import {
  LayoutDashboard, Package, Users, ShoppingCart, TrendingUp,
  Factory, DollarSign, Settings, ChevronRight, Menu, X, AlertTriangle
} from 'lucide-react';

export type Page =
  | 'dashboard' | 'inventory' | 'suppliers' | 'customers'
  | 'purchasing' | 'sales' | 'production' | 'finance' | 'settings';

const NAV: { id: Page; label: string; icon: React.ReactNode; group: string }[] = [
  { id: 'dashboard',  label: 'Dashboard',   icon: <LayoutDashboard size={16} />, group: 'main' },
  { id: 'inventory',  label: 'Inventory',   icon: <Package size={16} />,         group: 'operations' },
  { id: 'purchasing', label: 'Purchasing',  icon: <ShoppingCart size={16} />,    group: 'operations' },
  { id: 'sales',      label: 'Sales',       icon: <TrendingUp size={16} />,      group: 'operations' },
  { id: 'production', label: 'Production',  icon: <Factory size={16} />,         group: 'operations' },
  { id: 'suppliers',  label: 'Suppliers',   icon: <Users size={16} />,           group: 'partners' },
  { id: 'customers',  label: 'Customers',   icon: <Users size={16} />,           group: 'partners' },
  { id: 'finance',    label: 'Finance',     icon: <DollarSign size={16} />,      group: 'finance' },
  { id: 'settings',   label: 'Settings',    icon: <Settings size={16} />,        group: 'system' },
];

const GROUPS: Record<string, string> = {
  main: '',
  operations: 'OPERATIONS',
  partners: 'PARTNERS',
  finance: 'FINANCE',
  system: 'SYSTEM',
};

interface Props {
  page: Page;
  onNavigate: (p: Page) => void;
  children: React.ReactNode;
  lowStockCount?: number;
  companyName?: string;
}

export default function Layout({ page, onNavigate, children, lowStockCount = 0, companyName = 'ManufactureOS' }: Props) {
  const [open, setOpen] = useState(false);

  const groups = ['main', 'operations', 'partners', 'finance', 'system'];

  const Sidebar = () => (
    <aside className="h-full flex flex-col bg-zinc-950 border-r border-zinc-800 w-56">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-amber-400 rounded flex items-center justify-center">
            <Factory size={14} className="text-zinc-950" />
          </div>
          <div>
            <div className="text-white font-bold text-sm leading-none tracking-tight">{companyName}</div>
            <div className="text-zinc-500 text-xs mt-0.5">ERP System</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {groups.map(group => {
          const items = NAV.filter(n => n.group === group);
          return (
            <div key={group}>
              {GROUPS[group] && (
                <div className="text-zinc-600 text-[10px] font-semibold tracking-widest px-2 mb-1">
                  {GROUPS[group]}
                </div>
              )}
              {items.map(item => (
                <button
                  key={item.id}
                  onClick={() => { onNavigate(item.id); setOpen(false); }}
                  className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-sm transition-colors
                    ${page === item.id
                      ? 'bg-amber-400 text-zinc-950 font-semibold'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
                >
                  <span className="flex items-center gap-2">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.id === 'inventory' && lowStockCount > 0 && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${page === item.id ? 'bg-zinc-950 text-amber-400' : 'bg-red-500 text-white'}`}>
                      {lowStockCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-zinc-800">
        <div className="text-zinc-600 text-xs">v2.0 · Neon Postgres</div>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-zinc-900 text-zinc-100 font-sans overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden md:flex flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {open && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="w-56 flex-shrink-0"><Sidebar /></div>
          <div className="flex-1 bg-black/60" onClick={() => setOpen(false)} />
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center justify-between px-4 h-12 border-b border-zinc-800 bg-zinc-950 flex-shrink-0">
          <button onClick={() => setOpen(true)} className="md:hidden text-zinc-400 hover:text-white">
            <Menu size={18} />
          </button>
          <div className="flex items-center gap-1 text-zinc-500 text-sm">
            <span className="text-zinc-600">ManufactureOS</span>
            <ChevronRight size={12} />
            <span className="text-zinc-300 capitalize">{page}</span>
          </div>
          {lowStockCount > 0 && (
            <div className="flex items-center gap-1.5 text-amber-400 text-xs">
              <AlertTriangle size={13} />
              <span>{lowStockCount} low stock</span>
            </div>
          )}
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
