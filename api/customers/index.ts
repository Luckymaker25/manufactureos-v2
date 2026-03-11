import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../_db';
import { ok, created, serverError, methodNotAllowed } from '../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    if (req.method === 'GET') return ok(res, await sql`SELECT * FROM customers ORDER BY name`);
    if (req.method === 'POST') {
      const { name, contact='', email='', address='' } = req.body;
      if (!name?.trim()) return res.status(400).json({ error: 'name is required' });
      const [row] = await sql`INSERT INTO customers (name,contact,email,address) VALUES (${name.trim()},${contact},${email},${address}) RETURNING *`;
      return created(res, row);
    }
    return methodNotAllowed(res, ['GET','POST']);
  } catch (err) { return serverError(res, err); }
}
