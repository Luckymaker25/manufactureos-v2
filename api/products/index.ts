import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../_db';
import { ok, created, serverError, methodNotAllowed } from '../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    if (req.method === 'GET') {
      const products = await sql`SELECT * FROM products ORDER BY type,name`;
      const data = await Promise.all(products.map(async (p:any) => ({
        ...p,
        suppliers: await sql`SELECT s.id,s.name FROM suppliers s JOIN product_suppliers ps ON ps.supplier_id=s.id WHERE ps.product_id=${p.id}`,
        bom: p.type==='finished' ? await sql`SELECT b.id,b.raw_material_id,b.quantity,p2.name raw_material_name,p2.unit FROM bom b JOIN products p2 ON p2.id=b.raw_material_id WHERE b.finished_good_id=${p.id}` : []
      })));
      return ok(res, data);
    }
    if (req.method === 'POST') {
      const { name, sku, type, stock=0, unit='pcs', min_stock=0, cost_price=0, supplier_ids=[], bom=[] } = req.body;
      if (!name||!sku||!type) return res.status(400).json({ error: 'name, sku, type required' });
      const [p] = await sql`INSERT INTO products (name,sku,type,stock,unit,min_stock,cost_price) VALUES (${name},${sku},${type},${stock},${unit},${min_stock},${cost_price}) RETURNING *`;
      if (type==='raw' && supplier_ids.length) await Promise.all(supplier_ids.map((s:number) => sql`INSERT INTO product_suppliers VALUES (${p.id},${s}) ON CONFLICT DO NOTHING`));
      if (type==='finished' && bom.length) await Promise.all(bom.map((b:any) => sql`INSERT INTO bom (finished_good_id,raw_material_id,quantity) VALUES (${p.id},${b.raw_material_id},${b.quantity}) ON CONFLICT (finished_good_id,raw_material_id) DO UPDATE SET quantity=EXCLUDED.quantity`));
      return created(res, p);
    }
    return methodNotAllowed(res, ['GET','POST']);
  } catch (err) { return serverError(res, err); }
}
