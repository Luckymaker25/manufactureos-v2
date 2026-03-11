import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../_db';
import { ok, notFound, serverError, methodNotAllowed } from '../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    const id = Number(req.query.id);
    if (req.method === 'GET') {
      const [row] = await sql`SELECT * FROM customers WHERE id=${id}`;
      if (!row) return notFound(res);
      const history = await sql`SELECT o.reference_number po_number,o.date,p.name product_name,oi.quantity,oi.price,(oi.quantity*oi.price) total FROM orders o JOIN order_items oi ON oi.order_id=o.id JOIN products p ON p.id=oi.product_id WHERE o.type='sales' AND o.entity_id=${id} ORDER BY o.date DESC LIMIT 20`;
      return ok(res, { ...row, history });
    }
    if (req.method === 'PUT') {
      const { name, contact='', email='', address='' } = req.body;
      if (!name?.trim()) return res.status(400).json({ error: 'name is required' });
      const [row] = await sql`UPDATE customers SET name=${name.trim()},contact=${contact},email=${email},address=${address} WHERE id=${id} RETURNING *`;
      if (!row) return notFound(res);
      return ok(res, row);
    }
    return methodNotAllowed(res, ['GET','PUT']);
  } catch (err) { return serverError(res, err); }
}
