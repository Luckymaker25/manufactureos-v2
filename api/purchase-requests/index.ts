import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../_db';
import { ok, created, serverError, methodNotAllowed } from '../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    if (req.method === 'GET') {
      return ok(res, await sql`SELECT pr.*,p.name product_name,p.sku,p.unit,p.stock FROM purchase_requests pr JOIN products p ON p.id=pr.product_id ORDER BY pr.request_date DESC`);
    }
    if (req.method === 'POST') {
      const { product_id, requested_qty, notes='' } = req.body;
      if (!product_id||!requested_qty) return res.status(400).json({ error: 'product_id and requested_qty required' });
      const [row] = await sql`INSERT INTO purchase_requests (product_id,requested_qty,notes) VALUES (${product_id},${requested_qty},${notes}) RETURNING *`;
      const [result] = await sql`SELECT pr.*,p.name product_name,p.sku,p.unit FROM purchase_requests pr JOIN products p ON p.id=pr.product_id WHERE pr.id=${row.id}`;
      return created(res, result);
    }
    return methodNotAllowed(res, ['GET','POST']);
  } catch (err) { return serverError(res, err); }
}
