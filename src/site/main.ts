import { supabase } from '../lib/supabase';
import changelog from '../data/changelog.json';
import { initI18n, mountLangSwitch } from '../lib/i18n';
import { EN_SITE, PAT_SITE } from '../lib/i18n-en-site';

import { mountStats } from '../lib/stats';

initI18n(EN_SITE, PAT_SITE); mountLangSwitch(); mountStats();

// Public changelog: shows how often the game is updated
(() => {
  const box = document.getElementById('changelog'); if (!box) return;
  const months = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  const fmt = (d: string) => { const [y, m, da] = d.split('-').map(Number); return `${da} ${months[m - 1]} ${y}`; };
  const days = new Set(changelog.map((c) => c.d)).size;
  const sub = document.getElementById('clSub'); if (sub) sub.textContent = `${changelog.length} kemas kini dalam ${days} hari, sejak ${fmt(changelog[changelog.length - 1].d)}. Yang terbaru di atas.`;
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
  const row = (c: (typeof changelog)[number], i: number) => `<details${i < 1 ? ' open' : ''}><summary><small>v${c.v}</small>${esc(c.title)}<time>${fmt(c.d)} · ${c.t}</time></summary><ul>${c.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
  box.innerHTML = changelog.slice(0, 3).map(row).join('');
  if (changelog.length > 3) {
    const btn = document.createElement('button'); btn.className = 'btn ghost more'; btn.textContent = `Lihat semua ${changelog.length} kemas kini`;
    btn.onclick = () => { box.insertAdjacentHTML('beforeend', changelog.slice(3).map((c, i) => row(c, i + 3)).join('')); btn.remove(); };
    box.appendChild(btn);
  }
})();

// Home buttons: report / idea (works now), vendor and billboard (coming soon)
(() => {
  const $ = (id: string) => document.getElementById(id) as HTMLElement | null;
  const soon = $('dlgSoon') as HTMLDialogElement | null, fb = $('dlgFb') as HTMLDialogElement | null;
  const open = (t: string) => { ($('soonT') as HTMLElement).textContent = t; ($('soonD') as HTMLElement).textContent = 'Coming Soon'; soon?.showModal(); };
  $('oVendor')?.addEventListener('click', () => open('Jadi vendor'));
  $('oBoard')?.addEventListener('click', () => open('Sewa papan iklan'));
  // Legacy vendor links now show the same notice, never an application form.
  if (location.hash === '#vendor' || location.hash === '#beta') open('Jadi vendor');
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
