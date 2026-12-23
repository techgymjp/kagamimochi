// ストア用の画像を撮る： node scripts/store/shots.js （playwright が必要）
const { chromium } = require('playwright'), path = require('path');
const ROOT = path.join(__dirname, '../..'), OUT = path.join(ROOT, 'docs/store');
const tapAt = off => new Promise(done => {   // 直下の段から off ずらして落とす
  const f = () => {
    const g = __kagami.world;
    if (g.state === 'aim') {
      const n = g.pieces.length;
      if (Math.abs(g.held.x - (n ? g.pieces[n - 1].body.position.x : 0) - off) < 3) {
        document.querySelector('canvas').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, isPrimary: true }));
        return done();
      }
    }
    requestAnimationFrame(f);
  };
  f();
});
(async () => {
  const b = await chromium.launch();
  await Promise.all(['ja', 'en'].map(async lang => {
    const open = async (width, height, scale) => {
      const x = await b.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: true, isMobile: true, locale: lang });
      const p = await x.newPage();
      await p.route('http://localhost/**', r => { const u = new URL(r.request().url()).pathname; r.fulfill({ path: path.join(ROOT, u === '/' ? 'index.html' : u) }); });
      await p.addInitScript(() => localStorage.setItem('kagami.best', JSON.stringify(Array(9).fill(95))));
      await p.goto('http://localhost/'); await p.waitForSelector('body[data-screen=title]'); await p.waitForTimeout(300);
      return p;
    };
    const p = await open(360, 640, 3);
    const shot = n => p.screenshot({ path: `${OUT}/${lang}-${n}.png` });
    const stage = n => p.evaluate(n => document.querySelectorAll('#stages button')[n].click(), n);
    const settled = n => p.waitForFunction(n => __kagami.world.state === 'aim' && __kagami.world.pieces.length === n, n);
    await p.tap('#play'); await stage(3);
    for (let i = 1; i <= 3; i++) { await p.evaluate(tapAt, 0); await settled(i); }
    await p.waitForTimeout(150); await shot('1-stack');
    await p.evaluate(tapAt, 62); await p.waitForFunction(() => __kagami.world.state === 'fail'); await p.waitForTimeout(260); await shot('3-collapse');
    await p.waitForSelector('body[data-screen=result]'); await p.tap('#r-stages'); await shot('4-stages'); await stage(9);
    for (let i = 1; i <= 11; i++) { await p.evaluate(tapAt, 0); if (i < 11) await settled(i); }
    await p.waitForSelector('body[data-screen=result]'); await p.waitForTimeout(1500); await shot('2-complete');
    const f = await open(1024, 500, 1);
    await f.addStyleTag({ content: '.lang,.actions{display:none!important}#title{align-items:flex-start!important;justify-content:center}#title h1{margin:0 0 0 40px;width:470px;font-size:76px;text-align:start}canvas{translate:250px 0;scale:1.5;transform-origin:50% 62%}' });
    await f.waitForTimeout(300); await f.screenshot({ path: `${OUT}/feature-graphic-${lang}.png` });
  }));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
