import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from './_db';
import { ok, serverError } from './_helpers';

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    const [ap, ar] = await Promise.all([
      sql`SELECT o.id,o.reference_number,o.date,o.due_date,o.payment_status,s.name entity_name,
             SUM(oi.quantity*oi.price) total_amount,
             EXTRACT(DAY FROM NOW()-o.date)::int days_outstanding
          FROM orders o JOIN order_items oi ON oi.order_id=o.id JOIN suppliers s ON s.id=o.entity_id
          WHERE o.type='purchase' GROUP BY o.id,s.name ORDER BY o.date DESC`,
      sql`SELECT o.id,o.reference_number,o.date,o.due_date,o.payment_status,c.name entity_name,
             SUM(oi.quantity*oi.price) total_amount,
             EXTRACT(DAY FROM NOW()-o.date)::int days_outstanding
          FROM orders o JOIN order_items oi ON oi.order_id=o.id JOIN customers c ON c.id=o.entity_id
          WHERE o.type='sales' GROUP BY o.id,c.name ORDER BY o.date DESC`,
    ]);
    const bucket = (rows: any[]) => rows.reduce((b, r) => {
      if (r.payment_status !== 'unpaid') return b;
      const amt = Number(r.total_amount), d = r.days_outstanding ?? 0;
      if (d <= 30) b.d0 += amt; else if (d <= 60) b.d30 += amt; else if (d <= 90) b.d60 += amt; else b.d90 += amt;
      b.total += amt; return b;
    }, { d0: 0, d30: 0, d60: 0, d90: 0, total: 0 });
    return ok(res, { ap: { items: ap, aging: bucket(ap) }, ar: { items: ar, aging: bucket(ar) } });
  } catch (err) { return serverError(res, err); }
}
