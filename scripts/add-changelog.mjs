// Adds an entry to src/data/changelog.json (shown in the game's "Apa baru" and on merayap.my).
// Usage: npm run log -- "Tajuk pendek" "Perkara 1 untuk pemain" "Perkara 2" ...
// Write for players, in Bahasa Melayu. One entry per update they can see.
import fs from 'node:fs';
const [title, ...items] = process.argv.slice(2);
if (!title || !items.length) { console.error('usage: npm run log -- "Tajuk" "Perkara 1" ["Perkara 2" ...]'); process.exit(1); }
const f = new URL('../src/data/changelog.json', import.meta.url), list = JSON.parse(fs.readFileSync(f, 'utf8'));
const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
const g = k => parts.find(p => p.type === k).value, [maj, min] = list[0].v.split('.').map(Number);
list.unshift({ v: `${maj}.${min + 1}`, d: `${g('year')}-${g('month')}-${g('day')}`, t: `${g('hour') % 24 === 0 ? '00' : g('hour')}:${g('minute')}`, title, items });
fs.writeFileSync(f, JSON.stringify(list, null, 1) + '\n'); console.log(`v${list[0].v} added: ${title}`);
