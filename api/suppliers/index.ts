import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../_db';
import { ok, created, serverError, methodNotAllowed } from '../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    if (req.method === 'GET') {
      const rows = await sql`SELECT * FROM suppliers ORDER BY name`;
      const data = await Promise.all(rows.map(async (s:any) => ({ ...s, products: await sql`SELECT p.id,p.name,p.sku FROM products p JOIN product_suppliers ps ON ps.product_id=p.id WHERE ps.supplier_id=${s.id}` })));
      return ok(res, data);
    }
    if (req.method === 'POST') {
      const { name, contact='', email='', address='' } = req.body;
      if (!name?.trim()) return res.status(400).json({ error: 'name is required' });
      const [row] = await sql`INSERT INTO suppliers (name,contact,email,address) VALUES (${name.trim()},${contact},${email},${address}) RETURNING *`;
      return created(res, row);
    }
    return methodNotAllowed(res, ['GET','POST']);
  } catch (err) { return serverError(res, err); }
}
