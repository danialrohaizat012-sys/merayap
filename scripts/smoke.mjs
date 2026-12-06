// Smoke test: starts the Vite dev server, opens each page and each minigame/FPS mode in headless Chromium, and fails on any page error.
// Run: npm run smoke   (CI also runs it; first time locally: npx playwright install chromium)
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const PORT = 5197, BASE = `http://localhost:${PORT}`;
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
let failed = 0;
const ok = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); if (!cond) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitUp() { for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + '/')).ok) return; } catch (e) {} await sleep(500); } throw new Error('dev server did not start'); }

async function main() {
  await waitUp();
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true });
  const errors = [];
  const open = async (path = '/kb/?lang=en&lokal') => {
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await p.goto(BASE + path); await p.waitForTimeout(2000); return p;
  };
  const clean = name => { ok(name, errors.length === 0, errors.splice(0).slice(0, 2).join(' | ')); };

  // 1. static pages
  for (const path of ['/', '/privasi/', '/syarat-vendor/']) { const p = await open(path); await p.close(); clean('page ' + path); }

  // 2. game boots, minigames start
  const g = await open(); await g.evaluate(() => { document.getElementById('title').style.display = 'none'; }); clean('page /kb/ boots');
  for (const kind of ['pasar', 'sapu', 'litar', 'talam', 'umk', 'hrpz', 'lesen']) {
    await g.evaluate(k => { import('/src/game/minigames.js').then(m => m.playMini(k, { quiz: [1, 2, 3, 4].map(i => ({ q: 'Q' + i, a: ['a', 'b', 'c', 'd'] })) })); }, kind);
    await g.waitForTimeout(1200);
    const opened = await g.evaluate(() => !!document.querySelector('#mgame'));
    await g.evaluate(() => { const b = [...document.querySelectorAll('#mgame button')].find(x => /Mula|Start/i.test(x.textContent)); b && b.click(); }); await g.waitForTimeout(1500);
    await g.evaluate(() => { document.querySelector('#mgame .x, #mgame [aria-label]')?.click(); }); await g.waitForTimeout(500); // close like a player would, so the game loop stops
    ok('minigame ' + kind + ' opens', opened); clean('minigame ' + kind + ' runs');
  }
  await g.close();

  // 3. FPS solo: every map and class
  for (const [mapI, cls] of [[0, 0], [1, 1], [2, 2], [0, 3]]) {
    const p = await open();
    await p.evaluate(() => { document.getElementById('title').style.display = 'none'; import('/src/game/fps.js').then(m => m.playFps({ nick: 'T', onExit: () => {} })); }); await p.waitForTimeout(800);
    await p.evaluate(([m, c]) => { document.querySelector(`.lv button[data-m="${m}"]`).click(); document.querySelector(`.lv button[data-c="${c}"]`).click(); document.querySelector('#fSolo').click(); }, [mapI, cls]); await p.waitForTimeout(6500);
    const st = await p.evaluate(() => window.__fps ? { bots: window.__fps.others.size, hp: window.__fps.P.hp } : null);
    ok(`fps solo map ${mapI} class ${cls}`, !!st && st.bots === 3); clean(`fps solo map ${mapI} class ${cls} errors`); await p.close();
  }

  // 4. FPS online room (two tabs, same browser, BroadcastChannel)
  const A = await open(), B = await open(); const boot = p => p.evaluate(() => { document.getElementById('title').style.display = 'none'; import('/src/game/fps.js').then(m => m.playFps({ nick: 'T' + Math.random().toString(36).slice(2, 5), onExit: () => {} })); });
  await boot(A); await boot(B); await sleep(800);
  await A.evaluate(() => document.querySelector('#fMake').click()); await sleep(1500);
  const code = await A.evaluate(() => document.querySelector('.lbcode').textContent);
  await B.evaluate(c => { document.querySelector('#fCode').value = c; document.querySelector('#fJoin').click(); }, code); await sleep(3000);
  await A.evaluate(() => document.querySelector('#fGo').click()); await sleep(9000);
  const sa = await A.evaluate(() => window.__fps ? [...window.__fps.others.values()].map(o => o.bot ? 'b' : 'h').sort().join('') : null), sb = await B.evaluate(() => window.__fps ? [...window.__fps.others.values()].map(o => o.bot ? 'b' : 'h').sort().join('') : null);
  ok('fps online: both players see 1 human + 2 bots', sa === 'bbh' && sb === 'bbh', `${sa}/${sb}`); clean('fps online errors');
  await browser.close();
}

main().catch(e => { console.error(e); failed++; }).finally(() => { vite.kill(); console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed'); process.exit(failed ? 1 : 0); });
