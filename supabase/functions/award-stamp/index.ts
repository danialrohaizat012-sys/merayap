// POST /award-stamp
//  Player scans counter QR:   { mode: 'qr',   place_id, token, planned_before? }   (auth: player)
//  Vendor scans player card:  { mode: 'card', place_id, chip_hash }                (auth: vendor staff)
// Cop Emas only via a physical card scanned by staff; QR gives Cop biasa. One of each per player per place.
import { admin, caller, canPlay, cors, hmac, json, myDate } from '../_shared.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const uid = await caller(req);
  if (!uid) return json({ error: 'Sila log masuk dulu.' }, 401);
  const body = await req.json().catch(() => ({}));
  const db = admin();

  if (body.mode === 'qr') {
    if (!(await canPlay(uid))) return json({ error: 'Akses beta untuk Perintis sahaja buat masa ini.' }, 403);
    const { data: s } = await db.from('qr_secrets').select('secret').eq('place_id', body.place_id).maybeSingle();
    if (!s) return json({ error: 'Tempat tidak dikenali.' }, 404);
    const today = await hmac(s.secret, `${body.place_id}:${myDate()}`);
    if (body.token !== today) return json({ error: 'Kod QR dah tamat. Imbas kod terbaru di kaunter.' }, 400);
    const { error } = await db.from('stamps').upsert(
      { player_id: uid, place_id: body.place_id, kind: 'biasa', source: 'qr', planned_before: body.planned_before ?? null },
      { onConflict: 'player_id,place_id,kind', ignoreDuplicates: true });
    if (error) return json({ error: 'Tak dapat simpan cop.' }, 500);
    return json({ ok: true, kind: 'biasa' });
  }

  if (body.mode === 'card') {
    const { data: place } = await db.from('places').select('vendor_id').eq('id', body.place_id).maybeSingle();
    if (!place?.vendor_id) return json({ error: 'Tempat ini bukan kedai rakan.' }, 400);
    const { data: staff } = await db.from('vendor_members').select('role').eq('vendor_id', place.vendor_id).eq('user_id', uid).maybeSingle();
    if (!staff) return json({ error: 'Akaun ini bukan staf kedai.' }, 403);
    const { data: card } = await db.from('cards').select('player_id, serial, edition').eq('chip_hash', body.chip_hash).maybeSingle();
    if (!card?.player_id) return json({ error: 'Kad belum didaftarkan pada mana-mana pemain.' }, 404);
    const { error } = await db.from('stamps').upsert(
      { player_id: card.player_id, place_id: body.place_id, kind: 'emas', source: 'card' },
      { onConflict: 'player_id,place_id,kind', ignoreDuplicates: true });
    if (error) return json({ error: 'Tak dapat simpan cop.' }, 500);
    return json({ ok: true, kind: 'emas', serial: card.serial, edition: card.edition }); // no personal data returned
  }

  return json({ error: 'mode' }, 400);
});
