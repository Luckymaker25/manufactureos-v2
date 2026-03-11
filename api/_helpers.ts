import type { VercelRequest, VercelResponse } from '@vercel/node';

export function ok(res: VercelResponse, data: unknown) {
  return res.status(200).json(data);
}
export function created(res: VercelResponse, data: unknown) {
  return res.status(201).json(data);
}
export function notFound(res: VercelResponse, msg = 'Not found') {
  return res.status(404).json({ error: msg });
}
export function badRequest(res: VercelResponse, msg: string) {
  return res.status(400).json({ error: msg });
}
export function serverError(res: VercelResponse, err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  console.error('[API]', msg);
  return res.status(500).json({ error: msg });
}
export function methodNotAllowed(res: VercelResponse, allowed: string[]) {
  res.setHeader('Allow', allowed.join(', '));
  return res.status(405).json({ error: `Use: ${allowed.join(', ')}` });
}
export function ref(prefix: string) {
  return `${prefix}-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
}
