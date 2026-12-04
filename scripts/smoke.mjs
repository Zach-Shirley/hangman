// Headless Playwright smoke test. Usage: node scripts/smoke.mjs <dir-with-playwright> <base-url>
import { createRequire } from 'node:module';
import path from 'node:path';
const req = createRequire(path.resolve(process.argv[2] || '.', 'package.json'));
const { chromium } = req('playwright');
const url = process.argv[3] || 'http://127.0.0.1:5412/';
const b = await chromium.launch(); const errors = [];
const fail = m => { console.log('FAIL', m); process.exitCode = 1; }, ok = m => console.log('ok  ', m);
async function run(name, vp, touch) {
  const ctx = await b.newContext({ viewport: vp, hasTouch: touch, isMobile: touch }); const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); }); p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  await p.goto(url); await p.waitForTimeout(400);
  (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) ? fail(`${name} sideways scroll`) : ok(`${name} no sideways scroll`);
  await p.screenshot({ path: `test-shots/${name}-menu.png` });
  // vs bot: win
  await p.click('#m-bot'); await p.click('.cat-btn[data-cat="animals"]'); await p.waitForTimeout(300);
  const word = await p.evaluate(() => window.__hm.peek());
  for (const ch of [...new Set(word.replace(/ /g, ''))]) await p.click(`.key[data-k="${ch}"]`);
  await p.waitForTimeout(1200);
  (await p.isVisible('#end')) && (await p.textContent('#end-title')).includes('Saved') ? ok(`${name} bot win`) : fail(`${name} bot win`);
  await p.screenshot({ path: `test-shots/${name}-win.png` });
  // next word, then lose via keyboard
  await p.click('#end-next'); await p.waitForTimeout(200);
  const w2 = await p.evaluate(() => window.__hm.peek());
  const wrong = 'qzxjkwvbfy'.split('').filter(c => !w2.includes(c)).slice(0, 4);
  for (const c of wrong) await p.keyboard.press(c);
  await p.screenshot({ path: `test-shots/${name}-melting.png` });
  await p.click('#hint-btn'); await p.waitForTimeout(100);
  const left = await p.evaluate(() => window.__hm.game.miss); left === 5 ? ok(`${name} hint costs a melt`) : fail(`${name} hint miss=${left}`);
  const wrong2 = 'qzxjkwvbfyp'.split('').filter(c => !w2.includes(c) && !wrong.includes(c))[0];
  await p.keyboard.press(wrong2); await p.waitForTimeout(1500);
  (await p.isVisible('#end')) && (await p.textContent('#end-title')).includes('Puddle') ? ok(`${name} bot loss reveals word`) : fail(`${name} bot loss`);
  (await p.textContent('#end-word')).toLowerCase() === w2 ? ok(`${name} word revealed`) : fail(`${name} reveal`);
  await p.screenshot({ path: `test-shots/${name}-lose.png` });
  await p.click('#end-menu');
  // pass and play
  await p.click('#m-pass'); await p.fill('#secret', 'ab'); await p.click('#setup-go');
  (await p.textContent('#setup-err')) ? ok(`${name} rejects short secret`) : fail(`${name} short secret`);
  await p.fill('#secret', 'ice cream'); await p.fill('#clue', 'cold dessert'); await p.click('#setup-go'); await p.click('#pass-go');
  for (const c of 'icecram') await p.keyboard.press(c); await p.waitForTimeout(1000);
  (await p.isVisible('#end')) && (await p.textContent('#end-title')).includes('Player 2') ? ok(`${name} pass-and-play win`) : fail(`${name} pass win`);
  await p.click('#end-next'); (await p.isVisible('#s-setup')) && (await p.textContent('#setup-who')).startsWith('Player 2') ? ok(`${name} roles swap`) : fail(`${name} swap`);
  await ctx.close();
}
await run('desktop', { width: 1280, height: 720 }, false);
await run('phone', { width: 375, height: 667 }, true);
await run('phone-small', { width: 360, height: 560 }, true);
{ const ctx = await b.newContext({ viewport: { width: 800, height: 600 } }); const p = await ctx.newPage();
  await p.goto(url); await p.waitForTimeout(1500); await p.evaluate(() => navigator.serviceWorker.ready);
  await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(600);
  (await p.isVisible('#m-bot')) ? ok('offline reload works') : fail('offline reload failed'); await ctx.close(); }
console.log(errors.length ? 'console errors:\n' + errors.join('\n') : 'no console errors'); if (errors.length) process.exitCode = 1;
await b.close();
