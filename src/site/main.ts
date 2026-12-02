import { supabase } from '../lib/supabase';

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
