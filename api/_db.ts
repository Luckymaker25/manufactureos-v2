import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
export const sql = neon(process.env.DATABASE_URL);

let ready = false;

export async function initDb() {
  if (ready) return;
  await sql`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      company_name TEXT NOT NULL DEFAULT 'ManufactureOS',
      address TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      currency TEXT NOT NULL DEFAULT 'Rp'
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS suppliers (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      contact TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS customers (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      contact TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL CHECK(type IN ('raw','finished')),
      stock NUMERIC NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'pcs',
      min_stock NUMERIC NOT NULL DEFAULT 0,
      cost_price NUMERIC NOT NULL DEFAULT 0
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS product_suppliers (
      product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
      supplier_id INTEGER REFERENCES suppliers(id) ON DELETE CASCADE,
      PRIMARY KEY (product_id, supplier_id)
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS bom (
      id SERIAL PRIMARY KEY,
      finished_good_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      raw_material_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      quantity NUMERIC NOT NULL DEFAULT 1,
      UNIQUE(finished_good_id, raw_material_id)
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS transactions (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('in','out','production')),
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity NUMERIC NOT NULL,
      balance NUMERIC NOT NULL DEFAULT 0,
      category TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      date TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('purchase','sales')),
      entity_id INTEGER NOT NULL,
      reference_number TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed')),
      payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('paid','unpaid')),
      notes TEXT NOT NULL DEFAULT '',
      due_date DATE,
      date TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity NUMERIC NOT NULL,
      price NUMERIC NOT NULL DEFAULT 0
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS work_orders (
      id SERIAL PRIMARY KEY,
      batch_id TEXT NOT NULL UNIQUE,
      source_type TEXT NOT NULL CHECK(source_type IN ('Sales','Restock')),
      reference_no TEXT NOT NULL,
      finished_good_id INTEGER NOT NULL REFERENCES products(id),
      target_qty NUMERIC NOT NULL,
      good_qty NUMERIC NOT NULL DEFAULT 0,
      reject_qty NUMERIC NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending','Approved','WIP','Completed')),
      date TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS work_order_materials (
      id SERIAL PRIMARY KEY,
      work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
      raw_material_id INTEGER NOT NULL REFERENCES products(id),
      planned_qty NUMERIC NOT NULL,
      actual_qty NUMERIC
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS purchase_requests (
      id SERIAL PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id),
      requested_qty NUMERIC NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','ordered')),
      notes TEXT NOT NULL DEFAULT '',
      request_date TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  ready = true;
  await seed();
}

async function seed() {
  const [{ c }] = await sql`SELECT COUNT(*) as c FROM products`;
  if (Number(c) > 0) return;

  await sql`INSERT INTO settings (id) VALUES (1) ON CONFLICT DO NOTHING`;

  const [s1] = await sql`INSERT INTO suppliers (name,contact,email,address) VALUES ('PT Baja Nusantara','Budi Santoso','budi@baja.co.id','Jl. Industri No. 12, Bekasi') RETURNING id`;
  const [s2] = await sql`INSERT INTO suppliers (name,contact,email,address) VALUES ('CV Logam Jaya','Siti Rahayu','siti@logam.com','Jl. Raya Bogor KM 25') RETURNING id`;
  await sql`INSERT INTO customers (name,contact,email,address) VALUES ('PT Maju Bersama','Dewi Lestari','dewi@maju.com','Jl. Sudirman No. 45, Jakarta')`;
  await sql`INSERT INTO customers (name,contact,email,address) VALUES ('CV Karya Mandiri','Hendra Wijaya','hendra@karya.co.id','Jl. Gatot Subroto No. 8, Bandung')`;

  const [p1] = await sql`INSERT INTO products (name,sku,type,stock,unit,min_stock,cost_price) VALUES ('Steel Rod 10mm','RM-001','raw',450,'kg',100,12000) RETURNING id`;
  const [p2] = await sql`INSERT INTO products (name,sku,type,stock,unit,min_stock,cost_price) VALUES ('Aluminum Sheet','RM-002','raw',80,'sheet',100,35000) RETURNING id`;
  const [p3] = await sql`INSERT INTO products (name,sku,type,stock,unit,min_stock,cost_price) VALUES ('Rubber Seal','RM-003','raw',25,'pcs',200,5000) RETURNING id`;
  const [p4] = await sql`INSERT INTO products (name,sku,type,stock,unit,min_stock,cost_price) VALUES ('Valve Assembly A','FG-001','finished',120,'pcs',50,180000) RETURNING id`;
  const [p5] = await sql`INSERT INTO products (name,sku,type,stock,unit,min_stock,cost_price) VALUES ('Pipe Connector B','FG-002','finished',35,'pcs',40,95000) RETURNING id`;
  const [p6] = await sql`INSERT INTO products (name,sku,type,stock,unit,min_stock,cost_price) VALUES ('Hydraulic Pump C','FG-003','finished',8,'unit',20,450000) RETURNING id`;

  await sql`INSERT INTO product_suppliers VALUES (${p1.id},${s1.id}),(${p2.id},${s2.id}),(${p3.id},${s1.id}) ON CONFLICT DO NOTHING`;
  await sql`INSERT INTO bom (finished_good_id,raw_material_id,quantity) VALUES (${p4.id},${p1.id},2.5),(${p4.id},${p3.id},4),(${p5.id},${p2.id},1),(${p6.id},${p1.id},5),(${p6.id},${p2.id},2),(${p6.id},${p3.id},8)`;
  await sql`INSERT INTO transactions (type,product_id,quantity,category,notes,balance) VALUES ('in',${p1.id},200,'Purchase','Initial stock',450),('in',${p4.id},120,'Production','Initial stock',120)`;
}
