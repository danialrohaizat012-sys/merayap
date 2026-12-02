// POST /redeem-voucher  { code }   (auth: vendor staff)
// Marks a voucher code as used at the counter. Only staff of the voucher's vendor can redeem it.
import { admin, caller, cors, json } from '../_shared.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const uid = await caller(req);
  if (!uid) return json({ error: 'Sila log masuk dulu.' }, 401);
  const { code } = await req.json().catch(() => ({}));
  if (typeof code !== 'string' || code.length < 6) return json({ error: 'Kod tidak sah.' }, 400);
  const db = admin();
  const { data: claim } = await db.from('voucher_claims').select('id, status, expires_at, vouchers(vendor_id, title)').eq('code', code.toUpperCase()).maybeSingle();
  if (!claim) return json({ error: 'Kod tidak dijumpai.' }, 404);
  const vendorId = (claim.vouchers as { vendor_id: string } | null)?.vendor_id;
  const { data: staff } = await db.from('vendor_members').select('role').eq('vendor_id', vendorId).eq('user_id', uid).maybeSingle();
  if (!staff) return json({ error: 'Baucar ini untuk kedai lain.' }, 403);
  if (claim.status === 'redeemed') return json({ error: 'Baucar ini dah ditebus.' }, 409);
  if (new Date(claim.expires_at) < new Date()) return json({ error: 'Baucar dah tamat tempoh.' }, 410);
  const { error } = await db.from('voucher_claims').update({ status: 'redeemed', redeemed_at: new Date().toISOString(), redeemed_by: uid }).eq('id', claim.id).eq('status', 'issued');
  if (error) return json({ error: 'Tak dapat tebus sekarang.' }, 500);
  return json({ ok: true, title: (claim.vouchers as { title: string } | null)?.title });
});
