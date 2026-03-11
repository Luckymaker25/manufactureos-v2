import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from './_db';
import { ok, serverError, methodNotAllowed } from './_helpers';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    if (req.method === 'GET') {
      const [s] = await sql`SELECT * FROM settings WHERE id=1`;
      return ok(res, s ?? {});
    }
    if (req.method === 'PUT') {
      const { company_name, address, email, phone, currency } = req.body;
      const [s] = await sql`
        INSERT INTO settings (id,company_name,address,email,phone,currency) VALUES (1,${company_name},${address},${email},${phone},${currency??'Rp'})
        ON CONFLICT (id) DO UPDATE SET company_name=EXCLUDED.company_name,address=EXCLUDED.address,email=EXCLUDED.email,phone=EXCLUDED.phone,currency=EXCLUDED.currency
        RETURNING *`;
      return ok(res, s);
    }
    return methodNotAllowed(res, ['GET','PUT']);
  } catch (err) { return serverError(res, err); }
}
