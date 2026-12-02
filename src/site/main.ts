import { supabase } from '../lib/supabase';
import changelog from '../data/changelog.json';

const form = document.getElementById('betaForm') as HTMLFormElement | null;
const msg = document.getElementById('bMsg') as HTMLElement | null;

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!msg) return;
  const fd = new FormData(form);
  const name = String(fd.get('name') ?? '').trim();
  const whatsapp = String(fd.get('whatsapp') ?? '').replace(/[^\d+]/g, '');
  const consent = (document.getElementById('bConsent') as HTMLInputElement).checked;
  if (name.length < 2) { msg.textContent = 'Tulis nama kau dulu.'; return; }
  if (whatsapp.length < 9) { msg.textContent = 'Nombor WhatsApp tu macam tak lengkap.'; return; }
  if (!consent) { msg.textContent = 'Tandakan persetujuan PDPA untuk teruskan.'; return; }
  if (!supabase) { msg.textContent = 'Pendaftaran belum dibuka lagi. Cuba sekejap lagi.'; return; }
  msg.textContent = 'Menghantar…';
  const { error } = await supabase.from('beta_signups').insert({
    name, whatsapp, segment: String(fd.get('segment')), phone_model: String(fd.get('phone') ?? '').slice(0, 60), consent_pdpa: true,
  });
  msg.textContent = error ? 'Tak dapat hantar sekarang. Cuba lagi sekejap.' : 'Terima kasih! Kami akan hubungi kau melalui WhatsApp.';
  if (!error) form.reset();
});

// Public changelog: shows how often the game is updated
(() => {
  const box = document.getElementById('changelog'); if (!box) return;
  const months = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  const fmt = (d: string) => { const [y, m, da] = d.split('-').map(Number); return `${da} ${months[m - 1]} ${y}`; };
  const days = new Set(changelog.map((c) => c.d)).size;
  const sub = document.getElementById('clSub'); if (sub) sub.textContent = `${changelog.length} kemas kini dalam ${days} hari, sejak ${fmt(changelog[changelog.length - 1].d)}. Yang terbaru di atas.`;
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
  const row = (c: (typeof changelog)[number], i: number) => `<details${i < 2 ? ' open' : ''}><summary><small>v${c.v}</small>${esc(c.title)}<time>${fmt(c.d)} · ${c.t}</time></summary><ul>${c.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
  box.innerHTML = changelog.slice(0, 6).map(row).join('');
  if (changelog.length > 6) {
    const btn = document.createElement('button'); btn.className = 'btn ghost more'; btn.textContent = `Lihat semua ${changelog.length} kemas kini`;
    btn.onclick = () => { box.insertAdjacentHTML('beforeend', changelog.slice(6).map((c, i) => row(c, i + 6)).join('')); btn.remove(); };
    box.appendChild(btn);
  }
})();
