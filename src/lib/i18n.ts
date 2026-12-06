// Tiny runtime translator. Source language is Bahasa Melayu (the default). English is applied on top of the DOM,
// keyed by the exact Malay text, so Malay stays the source of truth and special brand words stay in BM.
// Keep in BM (never translate): Merayap, Kaki Rayap, Perintis, Pengasas, Pitis, Cop / Cop Emas, Pasport, Rakan Vendor,
// place names (Pasar Siti Khadijah, Masjid Muhammadi ...), NPC names (Pok Su ...).
export type Lang = 'ms' | 'en';
export type Pattern = [RegExp, (...m: string[]) => string];
const KEY = 'merayap-lang';

export function getLang(): Lang {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'ms') { localStorage.setItem(KEY, q); return q; }
    return localStorage.getItem(KEY) === 'en' ? 'en' : 'ms';
  } catch { return 'ms'; }
}
export function setLang(l: Lang) {
  try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
  const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.toString();
}

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT', 'CODE']);
let dict: Record<string, string> = {}, pats: Pattern[] = [];
const debug = typeof location !== 'undefined' && /[?&]i18n=debug/.test(location.search);
const missed = new Set<string>();

export function tr(s: string): string {
  const k = norm(s); if (!k) return s;
  const lead = s.match(/^\s*/)![0], trail = s.match(/\s*$/)![0];
  const hit = dict[k];
  if (hit !== undefined) return lead + hit + trail;
  for (const [re, fn] of pats) { const m = k.match(re); if (m) return lead + fn(...m.slice(1)) + trail; }
  if (debug && /[A-Za-z]{3}/.test(k) && !missed.has(k)) { missed.add(k); (window as unknown as { __missed: string[] }).__missed = [...missed]; }
  return s;
}

function node(n: Node) {
  if (n.nodeType === 3) { const t = n as Text; const v = tr(t.data); if (v !== t.data) t.data = v; return; }
  if (n.nodeType !== 1) return;
  const el = n as Element;
  if (SKIP.has(el.tagName)) return;
  for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const o = tr(v); if (o !== v) el.setAttribute(a, o); } }
  if (el.tagName === 'META') { const c = el.getAttribute('content'); if (c && /^(description|og:|twitter:)/.test(el.getAttribute('name') || el.getAttribute('property') || '')) { const o = tr(c); if (o !== c) el.setAttribute('content', o); } }
  el.childNodes.forEach(node);
}

export function initI18n(d: Record<string, string>, p: Pattern[] = []): Lang {
  const lang = getLang();
  document.documentElement.lang = lang === 'en' ? 'en' : 'ms';
  if (lang !== 'en') return lang;
  dict = {}; for (const k of Object.keys(d)) dict[norm(k)] = d[k];
  pats = p;
  node(document.documentElement);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'characterData') node(m.target);
      else if (m.type === 'attributes') { const el = m.target as Element; const v = el.getAttribute(m.attributeName as string); if (v) { const o = tr(v); if (o !== v) el.setAttribute(m.attributeName as string, o); } }
      else m.addedNodes.forEach(node);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  return lang;
}

/** Translate a runtime string (for text drawn on canvas etc.). */
export const t = (s: string): string => (getLang() === 'en' ? tr(s) : s);

/** Floating BM | EN switch. */
export function mountLangSwitch(host?: HTMLElement) {
  const cur = getLang();
  const b = document.createElement('div');
  b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Language');
  b.style.cssText = host ? 'display:inline-flex;gap:0' : 'position:absolute;top:max(10px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));z-index:50;display:flex';
  for (const l of ['ms', 'en'] as Lang[]) {
    const x = document.createElement('button'); x.type = 'button'; x.textContent = l === 'ms' ? 'BM' : 'EN'; x.setAttribute('translate', 'no');
    x.setAttribute('aria-pressed', String(l === cur));
    x.style.cssText = `font:800 13px/1 system-ui,sans-serif;padding:8px 12px;border:2px solid #FFE7AE;cursor:pointer;${l === 'ms' ? 'border-radius:999px 0 0 999px;' : 'border-radius:0 999px 999px 0;border-left:0;'}${l === cur ? 'background:#FFC93C;color:#1A1B3A;' : 'background:#141e24D9;color:#FFE7AE;'}`;
    x.onclick = () => { if (l !== cur) setLang(l); };
    b.appendChild(x);
  }
  (host || document.body).appendChild(b);
}
