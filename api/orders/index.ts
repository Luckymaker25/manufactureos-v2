import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../_db';
import { ok, created, serverError, methodNotAllowed, ref } from '../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    if (req.method === 'GET') {
      const { type, status } = req.query as Record<string,string>;
      let orders: any[];
      if (type && status) orders = await sql`SELECT * FROM orders WHERE type=${type} AND status=${status} ORDER BY date DESC`;
      else if (type) orders = await sql`SELECT * FROM orders WHERE type=${type} ORDER BY date DESC`;
      else orders = await sql`SELECT * FROM orders ORDER BY date DESC`;
      const data = await Promise.all(orders.map(async (o:any) => {
        const [items, [entity]] = await Promise.all([
          sql`SELECT oi.*,p.name product_name,p.sku,p.unit FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id=${o.id}`,
          o.type==='purchase' ? sql`SELECT name FROM suppliers WHERE id=${o.entity_id}` : sql`SELECT name FROM customers WHERE id=${o.entity_id}`
        ]);
        return { ...o, items, entity_name: entity?.name };
      }));
      return ok(res, data);
    }
    if (req.method === 'POST') {
      const { type, entity_id, items=[], notes='', status='pending', payment_status='unpaid', due_date } = req.body;
      if (!type||!entity_id||!items.length) return res.status(400).json({ error: 'type, entity_id, items required' });
      const refNo = ref(type==='purchase'?'PO':'INV');
      const [order] = await sql`INSERT INTO orders (type,entity_id,reference_number,status,payment_status,notes,due_date) VALUES (${type},${entity_id},${refNo},${status},${payment_status},${notes},${due_date??null}) RETURNING *`;
      await Promise.all(items.map((i:any) => sql`INSERT INTO order_items (order_id,product_id,quantity,price) VALUES (${order.id},${i.product_id},${i.quantity},${i.price??0})`));
      return created(res, { id: order.id, reference_number: refNo });
    }
    return methodNotAllowed(res, ['GET','POST']);
  } catch (err) { return serverError(res, err); }
}
