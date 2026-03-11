// ─── Types ───────────────────────────────────────────────────────────────────

export interface Settings { id: number; company_name: string; address: string; email: string; phone: string; currency: string; }
export interface Supplier { id: number; name: string; contact: string; email: string; address: string; products?: { id: number; name: string; sku: string }[]; history?: TxHistory[]; }
export interface Customer { id: number; name: string; contact: string; email: string; address: string; history?: TxHistory[]; }
export interface Product { id: number; name: string; sku: string; type: 'raw' | 'finished'; stock: number; unit: string; min_stock: number; cost_price: number; suppliers?: { id: number; name: string }[]; bom?: BomItem[]; history?: Transaction[]; }
export interface BomItem { id: number; raw_material_id: number; raw_material_name: string; quantity: number; unit: string; }
export interface Transaction { id: number; type: 'in' | 'out' | 'production'; product_id: number; product_name: string; sku: string; quantity: number; balance: number; category: string; notes: string; date: string; }
export interface TxHistory { po_number: string; date: string; product_name: string; quantity: number; price: number; total: number; }
export interface OrderItem { product_id: number; quantity: number; price?: number; }
export interface Order { id: number; type: 'purchase' | 'sales'; entity_id: number; entity_name?: string; reference_number: string; status: 'pending' | 'completed'; payment_status: 'paid' | 'unpaid'; notes: string; due_date?: string; date: string; items: (OrderItem & { product_name: string; sku: string; unit: string })[]; }
export interface WorkOrder { id: number; batch_id: string; source_type: 'Sales' | 'Restock'; reference_no: string; finished_good_id: number; product_name: string; sku: string; unit: string; target_qty: number; good_qty: number; reject_qty: number; status: 'Pending' | 'Approved' | 'WIP' | 'Completed'; date: string; }
export interface PurchaseRequest { id: number; product_id: number; product_name: string; sku: string; unit: string; stock: number; requested_qty: number; status: 'pending' | 'ordered'; notes: string; request_date: string; }
export interface DashboardData { stats: { products: number; lowStock: number; suppliers: number; customers: number; pendingPO: number; activeWO: number; ap: number; ar: number; }; recent: Transaction[]; stockChart: { name: string; sku: string; stock: number; min_stock: number; unit: string }[]; }
export interface FinanceData { ap: { items: any[]; aging: AgingBucket }; ar: { items: any[]; aging: AgingBucket }; }
export interface AgingBucket { d0: number; d30: number; d60: number; d90: number; total: number; }
export type EntityFormData = { name: string; contact: string; email: string; address: string; };

// ─── Client ──────────────────────────────────────────────────────────────────

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

const get = <T>(path: string) => request<T>('GET', path);
const post = <T>(path: string, body: unknown) => request<T>('POST', path, body);
const put = <T>(path: string, body: unknown) => request<T>('PUT', path, body);

export const api = {
  // Dashboard
  getDashboard: () => get<DashboardData>('/dashboard'),

  // Settings
  getSettings: () => get<Settings>('/settings'),
  updateSettings: (data: Partial<Settings>) => put<Settings>('/settings', data),

  // Finance
  getFinance: () => get<FinanceData>('/finance'),
  markPaid: (id: number, status: 'paid' | 'unpaid') => put<{ success: boolean }>(`/orders/${id}/payment`, { status }),

  // Products
  getProducts: () => get<Product[]>('/products'),
  getProduct: (id: number) => get<Product>(`/products/${id}`),
  addProduct: (data: Omit<Product, 'id'> & { supplier_ids?: number[]; bom?: { raw_material_id: number; quantity: number }[] }) => post<Product>('/products', data),
  updateProduct: (id: number, data: unknown) => put<Product>(`/products/${id}`, data),

  // Transactions
  getTransactions: () => get<Transaction[]>('/transactions'),
  addTransaction: (data: { type: 'in' | 'out'; product_id: number; quantity: number; category?: string; notes?: string }) => post<Transaction>('/transactions', data),

  // Suppliers
  getSuppliers: () => get<Supplier[]>('/suppliers'),
  getSupplier: (id: number) => get<Supplier>(`/suppliers/${id}`),
  addSupplier: (data: EntityFormData) => post<Supplier>('/suppliers', data),
  updateSupplier: (id: number, data: EntityFormData) => put<Supplier>(`/suppliers/${id}`, data),

  // Customers
  getCustomers: () => get<Customer[]>('/customers'),
  getCustomer: (id: number) => get<Customer>(`/customers/${id}`),
  addCustomer: (data: EntityFormData) => post<Customer>('/customers', data),
  updateCustomer: (id: number, data: EntityFormData) => put<Customer>(`/customers/${id}`, data),

  // Orders
  getOrders: (params?: { type?: string; status?: string }) => {
    const q = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : '';
    return get<Order[]>(`/orders${q}`);
  },
  createOrder: (data: { type: string; entity_id: number; items: OrderItem[]; notes?: string; status?: string; payment_status?: string; due_date?: string }) =>
    post<{ id: number; reference_number: string }>('/orders', data),
  receiveOrder: (id: number) => post<{ success: boolean }>(`/orders/${id}/receive`, {}),

  // Work Orders
  getWorkOrders: () => get<WorkOrder[]>('/work-orders'),
  createWorkOrder: (data: { source_type: string; reference_no: string; finished_good_id: number; target_qty: number }) =>
    post<WorkOrder>('/work-orders', data),
  updateWorkOrderStatus: (id: number, status: string, extra?: { good_qty?: number; reject_qty?: number }) =>
    put<WorkOrder>(`/work-orders/${id}/status`, { status, ...extra }),

  // Purchase Requests
  getPurchaseRequests: () => get<PurchaseRequest[]>('/purchase-requests'),
  createPurchaseRequest: (data: { product_id: number; requested_qty: number; notes?: string }) =>
    post<PurchaseRequest>('/purchase-requests', data),
};
