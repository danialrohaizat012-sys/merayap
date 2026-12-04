import { supabase, signInWithGoogle, signOut } from '../lib/supabase';

interface App {
  id: number; kind: 'beta' | 'vendor'; name: string; phone: string; email: string;
  business_type: string | null; business_name: string | null; social_url: string | null; maps_url: string | null;
  player_no: number | null; invite_code: string | null; status: string; admin_note: string | null; created_at: string;
}
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const STATUS = ['baru', 'disemak', 'lulus', 'ditolak', 'dihubungi'];
let rows: App[] = [], kind: 'beta' | 'vendor' = 'beta';

const safeUrl = (u: string | null) => { if (!u) return ''; try { const x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u); return x.protocol.startsWith('http') ? x.href : ''; } catch { return ''; } };
const fmtNo = (n: number | null) => (n ? '#' + String(n).padStart(3, '0') : '');
const fmtDate = (s: string) => new Date(s).toLocaleString('ms-MY', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kuala_Lumpur' });

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { class?: string } = {}, ...kids: (Node | string)[]) {
  const e = document.createElement(tag); const { class: c, ...rest } = props as Record<string, unknown>;
  if (c) e.className = String(c); Object.assign(e, rest); kids.forEach((k) => e.append(k)); return e;
}
function link(label: string, url: string | null) { const u = safeUrl(url); return u ? el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', textContent: label }) : document.createTextNode(''); }

async function save(id: number, patch: Partial<App>) {
  const { error } = await supabase!.from('applications').update(patch).eq('id', id);
  $('msg').textContent = error ? 'Gagal simpan: ' + error.message : '';
  if (!error) { const r = rows.find((x) => x.id === id); if (r) Object.assign(r, patch); }
}

function draw() {
  const q = (($('q') as HTMLInputElement).value || '').toLowerCase();
  const list = rows.filter((r) => r.kind === kind && (!q || [r.name, r.phone, r.email, r.business_name, r.business_type].join(' ').toLowerCase().includes(q)));
  $('count').textContent = kind === 'beta' ? `${list.length} beta tester (had 100 termasuk #001)` : `${list.length} permohonan vendor · ${rows.filter((r) => r.kind === 'vendor' && r.status === 'lulus').length} lulus`;
  const box = $('list'); box.replaceChildren();
  list.forEach((r) => {
    const wa = el('a', { href: 'https://wa.me/' + r.phone, target: '_blank', rel: 'noopener noreferrer', textContent: '+' + r.phone });
    const head = el('header', {}, el('b', { textContent: r.name }), el('span', { class: 'meta', textContent: fmtDate(r.created_at) }));
    if (r.kind === 'beta') head.prepend(el('span', { class: 'no', textContent: fmtNo(r.player_no) }));
    const card = el('div', { class: 'card' }, head, el('div', { class: 'meta' }, wa, ' · ', r.email));
    if (r.kind === 'vendor') card.append(el('div', { class: 'meta' }, `${r.business_name ?? ''} · ${r.business_type ?? ''} `, link('Media sosial', r.social_url), ' ', link('Google Maps', r.maps_url)));
    else card.append(el('div', { class: 'meta', textContent: 'Kod jemputan: ' + (r.invite_code ?? '') }));
    const sel = el('select'); STATUS.forEach((s) => { const o = el('option', { value: s, textContent: s }); o.selected = s === r.status; sel.append(o); });
    sel.onchange = () => save(r.id, { status: sel.value });
    const note = el('textarea', { placeholder: 'Catatan', value: r.admin_note ?? '' }); note.onchange = () => save(r.id, { admin_note: note.value });
    card.append(el('div', { class: 'row' }, 'Status: ', sel), note); box.append(card);
  });
}

async function load() {
  const { data, error } = await supabase!.from('applications').select('*').order('created_at', { ascending: true });
  if (error || !data) { $('msg').textContent = 'Tak dapat baca data.'; return; }
  if (!data.length) { const { data: adm } = await supabase!.rpc('is_admin'); if (!adm) { $('msg').textContent = 'Akaun ini bukan admin.'; return; } }
  rows = data as App[]; $('gate').hidden = true; $('app').hidden = false; draw();
}

function csv() {
  const cols: (keyof App)[] = ['id', 'kind', 'player_no', 'name', 'phone', 'email', 'business_type', 'business_name', 'social_url', 'maps_url', 'invite_code', 'status', 'admin_note', 'created_at'];
  const cell = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const text = [cols.join(','), ...rows.filter((r) => r.kind === kind).map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: `merayap-${kind}-${new Date().toISOString().slice(0, 10)}.csv` }); a.click();
}

async function start() {
  if (!supabase) { $('msg').textContent = 'Supabase belum disambung.'; return; }
  $('login').onclick = () => signInWithGoogle();
  $('out').onclick = async () => { await signOut(); location.reload(); };
  $('tBeta').onclick = () => { kind = 'beta'; $('tBeta').setAttribute('aria-selected', 'true'); $('tVendor').setAttribute('aria-selected', 'false'); draw(); };
  $('tVendor').onclick = () => { kind = 'vendor'; $('tVendor').setAttribute('aria-selected', 'true'); $('tBeta').setAttribute('aria-selected', 'false'); draw(); };
  $('q').oninput = draw; $('csv').onclick = csv;
  const { data } = await supabase.auth.getSession();
  if (data.session && !data.session.user.is_anonymous) load();
}
start();
