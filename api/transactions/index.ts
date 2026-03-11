import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../_db';
import { ok, created, serverError, methodNotAllowed } from '../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    if (req.method === 'GET') {
      return ok(res, await sql`SELECT t.*,p.name product_name,p.sku FROM transactions t JOIN products p ON p.id=t.product_id ORDER BY t.date DESC LIMIT 100`);
    }
    if (req.method === 'POST') {
      const { type, product_id, quantity, category='', notes='' } = req.body;
      if (!type||!product_id||!quantity) return res.status(400).json({ error: 'type, product_id, quantity required' });
      if (type==='in'||type==='production') await sql`UPDATE products SET stock=stock+${quantity} WHERE id=${product_id}`;
      else await sql`UPDATE products SET stock=stock-${quantity} WHERE id=${product_id}`;
      const [{ stock }] = await sql`SELECT stock FROM products WHERE id=${product_id}`;
      const [row] = await sql`INSERT INTO transactions (type,product_id,quantity,balance,category,notes) VALUES (${type},${product_id},${quantity},${stock},${category},${notes}) RETURNING *`;
      return created(res, row);
    }
    return methodNotAllowed(res, ['GET','POST']);
  } catch (err) { return serverError(res, err); }
}
