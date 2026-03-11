import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../_db';
import { ok, notFound, serverError, methodNotAllowed } from '../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    const id = Number(req.query.id);
    if (req.method === 'GET') {
      const [p] = await sql`SELECT * FROM products WHERE id=${id}`;
      if (!p) return notFound(res);
      const [suppliers, bom, history] = await Promise.all([
        sql`SELECT s.id,s.name FROM suppliers s JOIN product_suppliers ps ON ps.supplier_id=s.id WHERE ps.product_id=${id}`,
        sql`SELECT b.*,p2.name raw_material_name,p2.unit FROM bom b JOIN products p2 ON p2.id=b.raw_material_id WHERE b.finished_good_id=${id}`,
        sql`SELECT * FROM transactions WHERE product_id=${id} ORDER BY date DESC LIMIT 30`
      ]);
      return ok(res, { ...p, suppliers, bom, history });
    }
    if (req.method === 'PUT') {
      const { name, sku, type, stock, unit, min_stock, cost_price, supplier_ids=[], bom=[] } = req.body;
      const [p] = await sql`UPDATE products SET name=${name},sku=${sku},type=${type},stock=${stock},unit=${unit},min_stock=${min_stock},cost_price=${cost_price} WHERE id=${id} RETURNING *`;
      if (!p) return notFound(res);
      await sql`DELETE FROM product_suppliers WHERE product_id=${id}`;
      if (type==='raw' && supplier_ids.length) await Promise.all(supplier_ids.map((s:number) => sql`INSERT INTO product_suppliers VALUES (${id},${s}) ON CONFLICT DO NOTHING`));
      await sql`DELETE FROM bom WHERE finished_good_id=${id}`;
      if (type==='finished' && bom.length) await Promise.all(bom.map((b:any) => sql`INSERT INTO bom (finished_good_id,raw_material_id,quantity) VALUES (${id},${b.raw_material_id},${b.quantity})`));
      return ok(res, p);
    }
    return methodNotAllowed(res, ['GET','PUT']);
  } catch (err) { return serverError(res, err); }
}
