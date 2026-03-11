import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from './_db';
import { ok, serverError } from './_helpers';

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    const [[{ c: products }], [{ c: lowStock }], [{ c: suppliers }], [{ c: customers }],
           [{ c: pendingPO }], [{ c: activeWO }], [{ total: ap }], [{ total: ar }],
           recent, stockChart] = await Promise.all([
      sql`SELECT COUNT(*) c FROM products`,
      sql`SELECT COUNT(*) c FROM products WHERE stock < min_stock`,
      sql`SELECT COUNT(*) c FROM suppliers`,
      sql`SELECT COUNT(*) c FROM customers`,
      sql`SELECT COUNT(*) c FROM orders WHERE type='purchase' AND status='pending'`,
      sql`SELECT COUNT(*) c FROM work_orders WHERE status IN ('Pending','Approved','WIP')`,
      sql`SELECT COALESCE(SUM(oi.quantity*oi.price),0) total FROM orders o JOIN order_items oi ON oi.order_id=o.id WHERE o.type='purchase' AND o.payment_status='unpaid'`,
      sql`SELECT COALESCE(SUM(oi.quantity*oi.price),0) total FROM orders o JOIN order_items oi ON oi.order_id=o.id WHERE o.type='sales' AND o.payment_status='unpaid'`,
      sql`SELECT t.*,p.name product_name,p.sku FROM transactions t JOIN products p ON p.id=t.product_id ORDER BY t.date DESC LIMIT 8`,
      sql`SELECT name,sku,stock,min_stock,unit FROM products ORDER BY (stock::float/NULLIF(min_stock,0)) ASC LIMIT 8`,
    ]);
    return ok(res, {
      stats: { products: Number(products), lowStock: Number(lowStock), suppliers: Number(suppliers), customers: Number(customers), pendingPO: Number(pendingPO), activeWO: Number(activeWO), ap: Number(ap), ar: Number(ar) },
      recent, stockChart,
    });
  } catch (err) { return serverError(res, err); }
}
