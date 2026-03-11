import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../../_db';
import { ok, notFound, serverError, methodNotAllowed } from '../../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    if (req.method !== 'PUT') return methodNotAllowed(res, ['PUT']);
    const id = Number(req.query.id);
    const { status } = req.body;
    if (!['paid','unpaid'].includes(status)) return res.status(400).json({ error: 'status must be paid or unpaid' });
    const [row] = await sql`UPDATE orders SET payment_status=${status} WHERE id=${id} RETURNING id`;
    if (!row) return notFound(res, 'Order not found');
    return ok(res, { success: true });
  } catch (err) { return serverError(res, err); }
}
