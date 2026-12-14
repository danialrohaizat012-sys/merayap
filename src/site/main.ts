import { supabase } from '../lib/supabase';
import changelog from '../data/changelog.json';
import { initI18n, mountLangSwitch } from '../lib/i18n';
import { EN_SITE, PAT_SITE } from '../lib/i18n-en-site';

import { mountStats } from '../lib/stats';

initI18n(EN_SITE, PAT_SITE); mountLangSwitch(); mountStats();

const form = document.getElementById('betaForm') as HTMLFormElement | null;
const msg = document.getElementById('bMsg') as HTMLElement | null;
const slotInfo = document.getElementById('slotInfo') as HTMLElement | null;
const vFields = document.getElementById('vFields') as HTMLElement | null;
const VENDOR_OPEN = true; // applications are open; vendors are hand-picked and join for free
function render() {
  if (!form || !slotInfo || !vFields) return;
  vFields.hidden = false;
  form.hidden = !VENDOR_OPEN;
  slotInfo.textContent = VENDOR_OPEN ? 'Vendor tidak perlu bayar untuk berada dalam Merayap. Tertakluk kepada pemilihan oleh pasukan Merayap.' : 'Permohonan vendor belum dibuka.';
}
render();
const vendorDetails = document.getElementById('vendorDetails') as HTMLDetailsElement | null;
if (location.hash === '#vendor' || location.hash === '#beta') { if (vendorDetails) vendorDetails.open = true; document.getElementById('beta')?.scrollIntoView(); }

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!msg) return;
  const fd = new FormData(form);
  const v = (k: string) => String(fd.get(k) ?? '').trim();
  const consent = (document.getElementById('bConsent') as HTMLInputElement).checked;
  if (v('name').length < 2) { msg.textContent = 'Tulis nama dulu.'; return; }
  if (v('phone').replace(/\D/g, '').length < 9) { msg.textContent = 'Nombor telefon tu macam tak lengkap.'; return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))) { msg.textContent = 'Emel tu macam tak betul.'; return; }
  if ((v('btype').length < 2 || v('bname').length < 2)) { msg.textContent = 'Isi jenis dan nama perniagaan.'; return; }
  if (!consent) { msg.textContent = 'Tandakan persetujuan PDPA untuk teruskan.'; return; }
  if (!supabase) { msg.textContent = 'Pendaftaran belum dibuka lagi. Cuba sekejap lagi.'; return; }
  const file = (document.getElementById('fLogo') as HTMLInputElement).files?.[0] ?? null;
  const logoOk = (document.getElementById('fLogoOk') as HTMLInputElement).checked, termsOk = (document.getElementById('fTerms') as HTMLInputElement).checked;
  {
    if (!termsOk) { msg.textContent = 'Tandakan bahawa anda faham syarat vendor.'; return; }
    if (file && !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { msg.textContent = 'Logo mesti PNG, JPG atau WEBP.'; return; }
    if (file && file.size > 2 * 1024 * 1024) { msg.textContent = 'Logo terlalu besar (maksimum 2 MB).'; return; }
    if (file && !logoOk) { msg.textContent = 'Tandakan kebenaran untuk guna logo.'; return; }
  }
  const btn = document.getElementById('fSubmit') as HTMLButtonElement; btn.disabled = true; msg.textContent = 'Menghantar…';
  let logoPath: string | null = null;
  if (file) {
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    logoPath = `incoming/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from('vendor-logos').upload(logoPath, file, { contentType: file.type, upsert: false });
    if (up.error) { btn.disabled = false; msg.textContent = 'Logo tak dapat dimuat naik. Cuba lagi atau hantar tanpa logo.'; return; }
  }
  const { data, error } = await supabase.rpc('submit_application', {
    p_logo_path: logoPath, p_logo_consent: logoPath ? logoOk : false, p_terms: termsOk,
    p_kind: 'vendor', p_name: v('name'), p_phone: v('phone'), p_email: v('email'),
    p_business_type: v('btype'), p_business_name: v('bname'),
    p_social: v('social'), p_maps: v('maps'),
    p_consent: true, p_hp: v('website'),
  });
  btn.disabled = false;
  const r = data as { ok: boolean; closed?: boolean; error?: string; kind?: string; player_no?: number; code?: string } | null;
  if (error || !r) { msg.textContent = 'Tak dapat hantar sekarang. Cuba lagi sekejap.'; return; }
  if (r.closed) { msg.textContent = 'Permohonan vendor belum dibuka.'; return; }
  if (!r.ok) { msg.textContent = r.error ?? 'Tak dapat hantar sekarang.'; return; }
  form.reset();
  msg.textContent = 'Terima kasih! Permohonan vendor diterima. Kami akan hubungi anda jika terpilih.';
});

// Public changelog: shows how often the game is updated
(() => {
  const box = document.getElementById('changelog'); if (!box) return;
  const months = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  const fmt = (d: string) => { const [y, m, da] = d.split('-').map(Number); return `${da} ${months[m - 1]} ${y}`; };
  const days = new Set(changelog.map((c) => c.d)).size;
  const sub = document.getElementById('clSub'); if (sub) sub.textContent = `Kemas kini terkini Merayap, yang terbaru di atas.`;
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
  const row = (c: (typeof changelog)[number], i: number) => `<details${i < 1 ? ' open' : ''}><summary><small>v${c.v}</small>${esc(c.title)}<time>${fmt(c.d)} · ${c.t}</time></summary><ul>${c.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
  box.innerHTML = changelog.slice(0, 3).map(row).join('');
  if (changelog.length > 3) {
    const btn = document.createElement('button'); btn.className = 'btn ghost more'; btn.textContent = 'Lihat kemas kini terdahulu';
    btn.onclick = () => { box.insertAdjacentHTML('beforeend', changelog.slice(3).map((c, i) => row(c, i + 3)).join('')); btn.remove(); };
    box.appendChild(btn);
  }
})();

// Home buttons: report / idea, and the vendor card (opens the application form).
(() => {
  const $ = (id: string) => document.getElementById(id) as HTMLElement | null;
  const soon = $('dlgSoon') as HTMLDialogElement | null, fb = $('dlgFb') as HTMLDialogElement | null;
  $('oVendor')?.addEventListener('click', () => { render(); if (vendorDetails) vendorDetails.open = true; document.getElementById('beta')?.scrollIntoView({ behavior: 'smooth' }); });
  const open = (t: string) => { ($('soonT') as HTMLElement).textContent = t; ($('soonD') as HTMLElement).textContent = 'Coming Soon'; soon?.showModal(); };
  const showFeedback = (kind: 'idea' | 'isu') => { const r = $('fbRes'); if (r) r.textContent = ''; fk = kind; fb?.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', String((b as HTMLElement).dataset.k === kind))); fb?.showModal(); };
  $('oFb')?.addEventListener('click', () => showFeedback('idea'));
  $('oIdea')?.addEventListener('click', () => showFeedback('idea'));
  $('oReport')?.addEventListener('click', () => showFeedback('isu'));
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => (b.closest('dialog') as HTMLDialogElement).close()));
  let fk = 'isu';
  fb?.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => { fk = (b as HTMLElement).dataset.k ?? 'isu'; fb.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b))); }));
  document.getElementById('fbForm')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const res = $('fbRes') as HTMLElement, msgEl = $('fbMsg') as HTMLTextAreaElement;
    const m = msgEl.value.trim(); if (m.length < 5) { res.textContent = 'Tulis sikit lagi supaya kami faham.'; return; }
    if (!supabase) { res.textContent = 'Belum boleh hantar sekarang.'; return; }
    (document.getElementById('fbSend') as HTMLButtonElement).disabled = true; res.textContent = 'Menghantar…';
    const { data, error } = await supabase.rpc('submit_feedback', { p_kind: fk, p_message: m, p_contact: ($('fbContact') as HTMLInputElement).value.trim() || null, p_page: 'laman web', p_hp: ($('fbWeb') as HTMLInputElement).value });
    (document.getElementById('fbSend') as HTMLButtonElement).disabled = false;
    const r = data as { ok?: boolean; error?: string } | null;
    if (error || !r?.ok) { res.textContent = r?.error ?? 'Tak dapat hantar sekarang. Cuba lagi sekejap.'; return; }
    msgEl.value = ''; res.textContent = 'Terima kasih! Kami dah terima.'; setTimeout(() => fb?.close(), 1400);
  });
})();

// Mobile sticky "Mula Merayap": shows once the hero is scrolled past, hides again near the bottom call to action.
(() => {
  const bar = document.getElementById('stickyCta'), hero = document.getElementById('utama'), end = document.querySelector('.footer-cta');
  if (!bar || !hero || !('IntersectionObserver' in window)) return;
  let heroOut = false, endIn = false;
  const sync = () => { bar.hidden = !(heroOut && !endIn); document.body.classList.toggle('has-sticky', !bar.hidden); };
  new IntersectionObserver((e) => { heroOut = !e[0].isIntersecting; sync(); }).observe(hero);
  if (end) new IntersectionObserver((e) => { endIn = e[0].isIntersecting; sync(); }).observe(end);
})();
