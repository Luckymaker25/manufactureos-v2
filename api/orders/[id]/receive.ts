import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql, initDb } from '../../_db';
import { ok, notFound, serverError } from '../../_helpers';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await initDb();
    const id = Number(req.query.id);
    const [order] = await sql`SELECT * FROM orders WHERE id=${id}`;
    if (!order) return notFound(res, 'Order not found');
    const toReceive = await sql`SELECT * FROM order_items WHERE order_id=${id}`;
    await Promise.all(toReceive.map(async (item:any) => {
      await sql`UPDATE products SET stock=stock+${item.quantity} WHERE id=${item.product_id}`;
      const [{ stock }] = await sql`SELECT stock FROM products WHERE id=${item.product_id}`;
      await sql`INSERT INTO transactions (type,product_id,quantity,balance,category,notes) VALUES ('in',${item.product_id},${item.quantity},${stock},'Purchase',${order.reference_number})`;
    }));
    await sql`UPDATE orders SET status='completed' WHERE id=${id}`;
    return ok(res, { success: true });
  } catch (err) { return serverError(res, err); }
}
