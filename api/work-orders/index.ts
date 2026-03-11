import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../_db';
import { ok, created, serverError, methodNotAllowed } from '../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    if (req.method === 'GET') {
      return ok(res, await sql`SELECT wo.*,p.name product_name,p.sku,p.unit FROM work_orders wo JOIN products p ON p.id=wo.finished_good_id ORDER BY wo.date DESC`);
    }
    if (req.method === 'POST') {
      const { source_type, reference_no, finished_good_id, target_qty } = req.body;
      if (!source_type||!finished_good_id||!target_qty) return res.status(400).json({ error: 'source_type, finished_good_id, target_qty required' });
      const batch_id = `WO-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
      const [wo] = await sql`INSERT INTO work_orders (batch_id,source_type,reference_no,finished_good_id,target_qty) VALUES (${batch_id},${source_type},${reference_no??batch_id},${finished_good_id},${target_qty}) RETURNING *`;
      const bom = await sql`SELECT * FROM bom WHERE finished_good_id=${finished_good_id}`;
      if (bom.length) await Promise.all(bom.map((b:any) => sql`INSERT INTO work_order_materials (work_order_id,raw_material_id,planned_qty) VALUES (${wo.id},${b.raw_material_id},${Number(b.quantity)*Number(target_qty)})`));
      const [result] = await sql`SELECT wo.*,p.name product_name,p.sku FROM work_orders wo JOIN products p ON p.id=wo.finished_good_id WHERE wo.id=${wo.id}`;
      return created(res, result);
    }
    return methodNotAllowed(res, ['GET','POST']);
  } catch (err) { return serverError(res, err); }
}
