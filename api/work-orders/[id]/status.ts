import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../../_db';
import { ok, notFound, serverError, methodNotAllowed } from '../../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    if (req.method !== 'PUT') return methodNotAllowed(res, ['PUT']);
    const id = Number(req.query.id);
    const { status, good_qty, reject_qty } = req.body;
    const valid = ['Pending','Approved','WIP','Completed'];
    if (!valid.includes(status)) return res.status(400).json({ error: `status must be: ${valid.join(', ')}` });
    const [wo] = await sql`SELECT * FROM work_orders WHERE id=${id}`;
    if (!wo) return notFound(res, 'Work order not found');
    if (status === 'Completed') {
      const goodQty = good_qty ?? wo.target_qty;
      const rejectQty = reject_qty ?? 0;
      const mats = await sql`SELECT * FROM work_order_materials WHERE work_order_id=${id}`;
      await Promise.all(mats.map(async (m:any) => {
        await sql`UPDATE products SET stock=stock-${m.planned_qty} WHERE id=${m.raw_material_id}`;
        const [{ stock }] = await sql`SELECT stock FROM products WHERE id=${m.raw_material_id}`;
        await sql`INSERT INTO transactions (type,product_id,quantity,balance,category,notes) VALUES ('out',${m.raw_material_id},${m.planned_qty},${stock},'Production',${wo.batch_id})`;
      }));
      await sql`UPDATE products SET stock=stock+${goodQty} WHERE id=${wo.finished_good_id}`;
      const [{ stock }] = await sql`SELECT stock FROM products WHERE id=${wo.finished_good_id}`;
      await sql`INSERT INTO transactions (type,product_id,quantity,balance,category,notes) VALUES ('production',${wo.finished_good_id},${goodQty},${stock},'Production',${wo.batch_id})`;
      await sql`UPDATE work_orders SET status=${status},good_qty=${goodQty},reject_qty=${rejectQty} WHERE id=${id}`;
    } else {
      await sql`UPDATE work_orders SET status=${status} WHERE id=${id}`;
    }
    const [result] = await sql`SELECT wo.*,p.name product_name FROM work_orders wo JOIN products p ON p.id=wo.finished_good_id WHERE wo.id=${id}`;
    return ok(res, result);
  } catch (err) { return serverError(res, err); }
}
