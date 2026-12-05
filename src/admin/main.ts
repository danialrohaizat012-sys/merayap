import { supabase, signInPlainGoogle, signOut } from '../lib/supabase';

interface App {
  id: number; kind: 'beta' | 'vendor'; name: string; phone: string; email: string;
  business_type: string | null; business_name: string | null; social_url: string | null; maps_url: string | null;
  player_no: number | null; invite_code: string | null; logo_path: string | null; logo_consent: boolean; terms_ack: boolean; status: string; admin_note: string | null; created_at: string;
}
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const TPL = {
  kod: (r: App) => `Salam ${r.name}! Tahniah, anda terpilih jadi Perintis MerayapKB nombor ${fmtNo(r.player_no)}.\n\nKod jemputan anda: ${r.invite_code}\n\nBila beta bermula 7 Dis, buka merayap.my/kb, log masuk dengan Google dan masukkan kod ini di "Ada kod Perintis?". Kod ini untuk anda seorang sahaja, jangan kongsi ya.\n\nTerima kasih sebab sertai! Danial, BinaLab`,
  lulus: (r: App) => `Salam ${r.name}. Terima kasih sebab memohon jadi rakan vendor MerayapKB untuk ${r.business_name}.\n\nAlhamdulillah, permohonan anda terpilih. Boleh kita bincang butiran seterusnya (tempat dalam game, tarikh mula dan apa yang kami perlukan daripada anda)? Bila anda free?\n\nDanial, BinaLab`,
  gagal: (r: App) => `Salam ${r.name}. Terima kasih sebab berminat bawa ${r.business_name} ke MerayapKB.\n\nBuat masa ini kami belum dapat pilih kedai anda untuk musim ini sebab ruang untuk setiap kategori terhad. Kami simpan butiran anda dan akan hubungi semula kalau ada ruang untuk musim seterusnya.\n\nTerima kasih atas sokongan. Danial, BinaLab`,
};
const waLink = (r: App, msg: string) => 'https://wa.me/' + r.phone + '?text=' + encodeURIComponent(msg);
const STATUS = ['baru', 'disemak', 'lulus', 'ditolak', 'dihubungi'];
interface Fb { id: number; kind: string; message: string; contact: string | null; status: string; created_at: string }
let rows: App[] = [], fbRows: Fb[] = [], kind: 'beta' | 'vendor' | 'fb' = 'beta';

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

function drawFb() {
  const q = (($('q') as HTMLInputElement).value || '').toLowerCase();
  const list = fbRows.filter((r) => !q || (r.message + ' ' + (r.contact ?? '')).toLowerCase().includes(q)).slice().reverse();
  $('count').textContent = `${list.length} maklum balas · ${fbRows.filter((r) => r.status === 'baru').length} baru`;
  const box = $('list'); box.replaceChildren();
  list.forEach((r) => {
    const sel = el('select'); ['baru', 'dibaca', 'siap'].forEach((x) => { const o = el('option', { value: x, textContent: x }); o.selected = x === r.status; sel.append(o); });
    sel.onchange = async () => { const { error } = await supabase!.from('feedback').update({ status: sel.value }).eq('id', r.id); $('msg').textContent = error ? 'Gagal simpan: ' + error.message : ''; if (!error) r.status = sel.value; };
    box.append(el('div', { class: 'card' }, el('header', {}, el('b', { textContent: r.kind === 'isu' ? 'Isu' : 'Idea' }), el('span', { class: 'meta', textContent: fmtDate(r.created_at) })), el('div', { textContent: r.message }), el('div', { class: 'meta', textContent: r.contact ? 'Hubungi: ' + r.contact : 'Tiada kontak' }), el('div', { class: 'row' }, 'Status: ', sel)));
  });
}
function draw() {
  if (kind === 'fb') return drawFb();
  const q = (($('q') as HTMLInputElement).value || '').toLowerCase();
  const list = rows.filter((r) => r.kind === (kind as string) && (!q || [r.name, r.phone, r.email, r.business_name, r.business_type].join(' ').toLowerCase().includes(q)));
  $('count').textContent = kind === 'beta' ? `${list.length} beta tester (had 100 termasuk #001)` : `${list.length} permohonan vendor · ${rows.filter((r) => r.kind === 'vendor' && r.status === 'lulus').length} lulus`;
  const box = $('list'); box.replaceChildren();
  list.forEach((r) => {
    const wa = el('a', { href: 'https://wa.me/' + r.phone, target: '_blank', rel: 'noopener noreferrer', textContent: '+' + r.phone });
    const head = el('header', {}, el('b', { textContent: r.name }), el('span', { class: 'meta', textContent: fmtDate(r.created_at) }));
    if (r.kind === 'beta') head.prepend(el('span', { class: 'no', textContent: fmtNo(r.player_no) }));
    const card = el('div', { class: 'card' }, head, el('div', { class: 'meta' }, wa, ' · ', r.email));
    if (r.kind === 'vendor') card.append(el('div', { class: 'meta' }, `${r.business_name ?? ''} · ${r.business_type ?? ''} `, link('Media sosial', r.social_url), ' ', link('Google Maps', r.maps_url)));
    if (r.kind === 'vendor') {
      card.append(el('div', { class: 'meta', textContent: `Syarat percubaan: ${r.terms_ack ? 'faham' : 'belum'} · Kebenaran logo: ${r.logo_path ? (r.logo_consent ? 'ya' : 'TIDAK') : 'tiada logo'}` }));
      if (r.logo_path && r.logo_consent) {
        const holder = el('div', { class: 'meta' }); card.append(holder);
        supabase!.storage.from('vendor-logos').createSignedUrl(r.logo_path, 600).then(({ data }) => { if (data?.signedUrl) { const im = el('img', { src: data.signedUrl, alt: 'Logo ' + (r.business_name ?? '') }); im.style.cssText = 'max-height:90px;max-width:220px;border:1px solid #E3D8BF;border-radius:8px;background:#fff'; holder.append(im); } });
      }
    }
    else card.append(el('div', { class: 'meta', textContent: 'Kod jemputan: ' + (r.invite_code ?? '') }));
    const sel = el('select'); STATUS.forEach((s) => { const o = el('option', { value: s, textContent: s }); o.selected = s === r.status; sel.append(o); });
    sel.onchange = () => save(r.id, { status: sel.value });
    const note = el('textarea', { placeholder: 'Catatan', value: r.admin_note ?? '' }); note.onchange = () => save(r.id, { admin_note: note.value });
    const wab = (label: string, msg: string) => { const a = el('a', { class: 'btn alt', href: waLink(r, msg), target: '_blank', rel: 'noopener noreferrer', textContent: label }); a.style.cssText = 'display:inline-flex;align-items:center;text-decoration:none;color:inherit'; return a; };
    const acts = el('div', { class: 'row' }, 'Status: ', sel);
    if (r.kind === 'beta') acts.append(wab('WA: hantar kod', TPL.kod(r))); else acts.append(wab('WA: lulus', TPL.lulus(r)), wab('WA: tak berjaya', TPL.gagal(r)));
    card.append(acts, note); box.append(card);
  });
}

async function load() {
  const fb = await supabase!.from('feedback').select('*').order('created_at', { ascending: true }); fbRows = (fb.data as Fb[]) ?? [];
  const { data, error } = await supabase!.from('applications').select('*').order('created_at', { ascending: true });
  if (error || !data) { $('msg').textContent = 'Tak dapat baca data.'; return; }
  if (!data.length) { const { data: adm } = await supabase!.rpc('is_admin'); if (!adm) { $('msg').textContent = 'Akaun ini bukan admin.'; return; } }
  rows = data as App[]; $('gate').hidden = true; $('app').hidden = false; draw();
}

function csv() {
  const cols: (keyof App)[] = ['id', 'kind', 'player_no', 'name', 'phone', 'email', 'business_type', 'business_name', 'social_url', 'maps_url', 'invite_code', 'status', 'admin_note', 'created_at'];
  const cell = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const text = [cols.join(','), ...rows.filter((r) => r.kind === (kind === 'fb' ? 'beta' : kind)).map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: `merayap-${kind}-${new Date().toISOString().slice(0, 10)}.csv` }); a.click();
}

async function start() {
  if (!supabase) { $('msg').textContent = 'Supabase belum disambung.'; return; }
  $('login').onclick = () => signInPlainGoogle();
  $('out').onclick = async () => { await signOut(); location.reload(); };
  const tabs: Record<string, 'beta' | 'vendor' | 'fb'> = { tBeta: 'beta', tVendor: 'vendor', tFb: 'fb' };
  Object.entries(tabs).forEach(([id, k]) => { $(id).onclick = () => { kind = k; Object.keys(tabs).forEach((t) => $(t).setAttribute('aria-selected', String(t === id))); draw(); }; });
  $('q').oninput = draw; $('csv').onclick = csv;
  const { data } = await supabase.auth.getSession();
  if (data.session && !data.session.user.is_anonymous) load();
}
start();
