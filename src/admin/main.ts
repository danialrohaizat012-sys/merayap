import { supabase, signInPlainGoogle, signOut } from '../lib/supabase';

interface App {
  id: number; kind: 'beta' | 'vendor'; name: string; phone: string; email: string;
  business_type: string | null; business_name: string | null; social_url: string | null; maps_url: string | null;
  player_no: number | null; invite_code: string | null; logo_path: string | null; logo_consent: boolean; terms_ack: boolean; status: string; admin_note: string | null; created_at: string;
}
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const TPL = {
  kod: (r: App) => `Salam ${r.name}! Tahniah, anda terpilih jadi Perintis MerayapKB nombor ${fmtNo(r.player_no)}.\n\nKod jemputan anda: ${r.invite_code}\n\nBila beta bermula 7 Dis, buka merayap.my/kb, log masuk dengan Google dan masukkan kod ini di "Ada kod Perintis?". Kod ini untuk anda seorang sahaja, jangan kongsi ya.\n\nTerima kasih sebab sertai!\n\nDanial,\nKaki Rayap No. 1`,
  lulus: (r: App) => `Salam ${r.name}. Terima kasih sebab memohon jadi rakan vendor MerayapKB untuk ${r.business_name}.\n\nAlhamdulillah, permohonan anda terpilih. Boleh kita bincang butiran seterusnya (tempat dalam game, tarikh mula dan apa yang kami perlukan daripada anda)? Bila anda free?\n\nDanial,\nKaki Rayap No. 1`,
  gagal: (r: App) => `Salam ${r.name}. Terima kasih sebab berminat bawa ${r.business_name} ke MerayapKB.\n\nBuat masa ini kami belum dapat pilih kedai anda untuk musim ini sebab ruang untuk setiap kategori terhad. Kami simpan butiran anda dan akan hubungi semula kalau ada ruang untuk musim seterusnya.\n\nTerima kasih atas sokongan.\n\nDanial,\nKaki Rayap No. 1`,
};
const waLink = (r: App, msg: string) => 'https://wa.me/' + r.phone + '?text=' + encodeURIComponent(msg);
const STATUS = ['baru', 'disemak', 'lulus', 'ditolak', 'dihubungi'];
interface Fb { id: number; kind: string; message: string; contact: string | null; status: string; created_at: string }
interface Pl { player_no: number; title: string; email: string | null; name: string | null; created_at: string; last_sign_in_at: string | null; mission: number | null; stamps: number | null; pitis: number | null; watak: string | null; licence: boolean | null; bag: boolean | null; items: number | null; progress_at: string | null }
interface Er { last_seen: string; hits: number; message: string; source: string; page: string | null; ver: string | null; ua: string | null }
let rows: App[] = [], fbRows: Fb[] = [], plRows: Pl[] = [], errRows: Er[] = [], errMsg = '', guests = 0, kind: 'beta' | 'vendor' | 'fb' | 'players' | 'err' = 'beta';
// WhatsApp group invite links, stored in admin_settings (admin only). Keys match the table's check constraint.
const WA: Record<'vendor' | 'perintis' | 'kaki', string> = { vendor: '', perintis: '', kaki: '' };
const WA_KEY = { vendor: 'wa_group_vendor', perintis: 'wa_group_perintis', kaki: 'wa_group_kaki_rayap' } as const;
const GROUP_MSG = {
  vendor: (name: string, link: string) => `Salam ${name}! Jemput sertai group WhatsApp Rakan Vendor MerayapKB untuk info percubaan 30 hari dan pengumuman:\n${link}\n\nDanial,\nKaki Rayap No. 1`,
  perintis: (name: string, link: string) => `Salam ${name}! Jemput sertai group WhatsApp Perintis MerayapKB (beta bermula 7 Dis) untuk lapor pepijat dan info terkini:\n${link}\n\nDanial,\nKaki Rayap No. 1`,
  kaki: (_name: string, link: string) => `Jom join komuniti Kaki Rayap di WhatsApp group! Berbual, kongsi tip dan dapat info terkini MerayapKB:\n${link}`,
};
/** Opens WhatsApp with the group invite. With a phone it goes straight to that person; without, WhatsApp lets you pick who to send to. */
function groupBtn(label: string, key: 'vendor' | 'perintis' | 'kaki', name = '', phone = '') {
  const b = el('button', { class: 'btn alt', textContent: label });
  b.onclick = () => {
    const link = safeUrl(WA[key]);
    if (!link) { $('msg').textContent = 'Isi pautan group dulu (kotak "Pautan group WhatsApp" di atas), kemudian Simpan.'; ($('wa') as HTMLDetailsElement).open = true; $('wa').scrollIntoView(); return; }
    $('msg').textContent = '';
    window.open((phone ? 'https://wa.me/' + phone : 'https://wa.me/') + '?text=' + encodeURIComponent(GROUP_MSG[key](name, link)), '_blank', 'noopener,noreferrer');
  };
  return b;
}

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
// Errors the game reported from players' phones (client_errors, last 3 days, grouped by message; admin_errors() is admin-only).
function drawErr() {
  const q = (($('q') as HTMLInputElement).value || '').toLowerCase();
  const list = errRows.filter((r) => !q || [r.message, r.source, r.page, r.ver, r.ua].join(' ').toLowerCase().includes(q));
  $('count').textContent = errMsg || `${list.length} jenis ralat dalam 3 hari terakhir · ${list.reduce((n, r) => n + r.hits, 0)} kejadian`;
  const box = $('list'); box.replaceChildren();
  list.forEach((r) => box.append(el('div', { class: 'card' },
    el('header', {}, el('span', {}, el('span', { class: 'no', textContent: '×' + r.hits }), ' ', el('b', { textContent: r.source })), el('span', { class: 'meta', textContent: 'Terakhir ' + fmtDate(r.last_seen) })),
    el('div', { class: 'meta', textContent: r.message }),
    el('div', { class: 'meta', textContent: `${r.page ?? ''} · versi ${r.ver ?? '-'}` }), el('div', { class: 'meta', textContent: r.ua ?? '' }))));
}
function drawPlayers() {
  const q = (($('q') as HTMLInputElement).value || '').toLowerCase();
  const list = plRows.filter((r) => !q || [r.name, r.email, fmtNo(r.player_no), r.title].join(' ').toLowerCase().includes(q));
  $('count').textContent = `${list.length} pemain berdaftar (Google) · ${guests} tetamu yang main tanpa log masuk`;
  const box = $('list'); box.replaceChildren();
  list.forEach((r) => {
    const head = el('header', {}, el('span', {}, el('span', { class: 'no', textContent: fmtNo(r.player_no) }), ' ', el('b', { textContent: r.name || '(tiada nama)' }), ' · ' + r.title), el('span', { class: 'meta', textContent: 'Daftar ' + fmtDate(r.created_at) }));
    const prog = r.mission === null ? 'Belum mula main' : `Main quest ${Math.min(r.mission, 8)}/8 · ${r.stamps ?? 0} cop · ${r.pitis ?? 0} Pitis · ${r.items ?? 0} barang · watak ${r.watak ?? '-'} · lesen ${r.licence ? 'ya' : 'tidak'} · beg ${r.bag ? 'ya' : 'tidak'}`;
    box.append(el('div', { class: 'card' }, head, el('div', { class: 'meta', textContent: r.email ?? '' }), el('div', { class: 'meta', textContent: prog }), el('div', { class: 'meta', textContent: `Log masuk terakhir: ${r.last_sign_in_at ? fmtDate(r.last_sign_in_at) : '-'} · Simpan terakhir: ${r.progress_at ? fmtDate(r.progress_at) : '-'}` }), el('div', { class: 'row' }, groupBtn('WA: kongsi group Kaki Rayap', 'kaki'))));
  });
}
function draw() {
  const extra = $('extra'); extra.replaceChildren();
  if (kind === 'beta') extra.append(groupBtn('Kongsi group Perintis (pilih kenalan di WhatsApp)', 'perintis'));
  if (kind === 'vendor') extra.append(groupBtn('Kongsi group Vendor (pilih kenalan di WhatsApp)', 'vendor'));
  if (kind === 'players') extra.append(groupBtn('Kongsi group Kaki Rayap (pilih kenalan di WhatsApp)', 'kaki'));
  if (kind === 'players') return drawPlayers();
  if (kind === 'fb') return drawFb();
  if (kind === 'err') return drawErr();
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
    if (r.kind === 'beta') acts.append(wab('WA: hantar kod', TPL.kod(r)), groupBtn('WA: jemput group Perintis', 'perintis', r.name, r.phone)); else acts.append(wab('WA: lulus', TPL.lulus(r)), wab('WA: tak berjaya', TPL.gagal(r)), groupBtn('WA: jemput group Vendor', 'vendor', r.name, r.phone));
    card.append(acts, note); box.append(card);
  });
}

async function load() {
  const fb = await supabase!.from('feedback').select('*').order('created_at', { ascending: true }); fbRows = (fb.data as Fb[]) ?? [];
  const { data, error } = await supabase!.from('applications').select('*').order('created_at', { ascending: true });
  if (error || !data) { $('msg').textContent = 'Tak dapat baca data.'; return; }
  if (!data.length) { const { data: adm } = await supabase!.rpc('is_admin'); if (!adm) { $('msg').textContent = 'Akaun ini bukan admin.'; return; } }
  const st = await supabase!.from('admin_settings').select('key,value');
  (st.data ?? []).forEach((x: { key: string; value: string }) => { (Object.keys(WA_KEY) as (keyof typeof WA_KEY)[]).forEach((k) => { if (WA_KEY[k] === x.key) WA[k] = x.value; }); });
  ($('waVendor') as HTMLInputElement).value = WA.vendor; ($('waPerintis') as HTMLInputElement).value = WA.perintis; ($('waKaki') as HTMLInputElement).value = WA.kaki;
  const pl = await supabase!.rpc('admin_players');
  if (pl.data) { plRows = (pl.data as { players: Pl[] }).players; guests = (pl.data as { guests: number }).guests; } else if (pl.error) $('msg').textContent = 'Senarai pemain gagal: ' + pl.error.message;
  const er = await supabase!.rpc('admin_errors'); if (er.data) { errRows = er.data as Er[]; errMsg = ''; } else if (er.error) errMsg = 'Senarai ralat gagal: ' + er.error.message;
  rows = data as App[]; $('gate').hidden = true; $('app').hidden = false; draw();
}

function csv() {
  if (kind === 'err') return;
  if (kind === 'players') {
    const pc: (keyof Pl)[] = ['player_no', 'title', 'name', 'email', 'mission', 'stamps', 'pitis', 'watak', 'licence', 'bag', 'items', 'created_at', 'last_sign_in_at', 'progress_at'];
    const pcell = (v: unknown) => { let t = String(v ?? ''); if (/^[=+\-@]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const txt = [pc.join(','), ...plRows.map((r) => pc.map((c) => pcell(r[c])).join(','))].join('\n');
    el('a', { href: URL.createObjectURL(new Blob([txt], { type: 'text/csv' })), download: `merayap-pemain-${new Date().toISOString().slice(0, 10)}.csv` }).click(); return;
  }
  const cols: (keyof App)[] = ['id', 'kind', 'player_no', 'name', 'phone', 'email', 'business_type', 'business_name', 'social_url', 'maps_url', 'invite_code', 'status', 'admin_note', 'created_at'];
  const cell = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const text = [cols.join(','), ...rows.filter((r) => r.kind === (kind === 'fb' ? 'beta' : kind)).map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: `merayap-${kind}-${new Date().toISOString().slice(0, 10)}.csv` }); a.click();
}

async function start() {
  if (!supabase) { $('msg').textContent = 'Supabase belum disambung.'; return; }
  $('login').onclick = () => signInPlainGoogle();
  $('out').onclick = async () => { await signOut(); location.reload(); };
  const tabs: Record<string, 'beta' | 'vendor' | 'fb' | 'players' | 'err'> = { tBeta: 'beta', tVendor: 'vendor', tPlayers: 'players', tFb: 'fb', tErr: 'err' };
  Object.entries(tabs).forEach(([id, k]) => { $(id).onclick = () => { kind = k; Object.keys(tabs).forEach((t) => $(t).setAttribute('aria-selected', String(t === id))); draw(); }; });
  $('q').oninput = draw; $('csv').onclick = csv;
  $('waSave').onclick = async () => {
    const vals = { vendor: ($('waVendor') as HTMLInputElement).value.trim(), perintis: ($('waPerintis') as HTMLInputElement).value.trim(), kaki: ($('waKaki') as HTMLInputElement).value.trim() };
    const bad = (Object.entries(vals) as [keyof typeof vals, string][]).find(([, v]) => v && !/^https:\/\/chat\.whatsapp\.com\/\S+$/.test(v));
    if (bad) { $('msg').textContent = 'Pautan group mesti bermula dengan https://chat.whatsapp.com/'; return; }
    const { error } = await supabase!.from('admin_settings').upsert((Object.keys(WA_KEY) as (keyof typeof WA_KEY)[]).map((k) => ({ key: WA_KEY[k], value: vals[k] })));
    $('msg').textContent = error ? 'Gagal simpan: ' + error.message : 'Pautan group disimpan.';
    if (!error) Object.assign(WA, vals);
  };
  const { data } = await supabase.auth.getSession();
  if (data.session && !data.session.user.is_anonymous) load();
}
start();
