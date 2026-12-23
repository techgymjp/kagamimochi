// Google Play 用の画像を 20 言語ぶん撮る： node scripts/store/shots.js [言語コード…]（playwright と Noto フォントが必要）
// 画面は実際のゲーム。物理の時間だけ早送りする
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const { CODES } = require('./listings.js');
const ROOT = path.join(__dirname, '../..'), OUT = path.join(ROOT, 'docs/store/play');
const list = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CODES);

async function open(b, lang, width, height, scale) {
  const x = await b.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: true, isMobile: true, locale: lang });
  const p = await x.newPage();
  p.on('pageerror', e => { console.log(lang, e.message); process.exitCode = 1; });
  await p.route('http://localhost/**', r => { const u = new URL(r.request().url()).pathname; r.fulfill({ path: path.join(ROOT, u === '/' ? 'index.html' : u) }); });
  await p.addInitScript(lang => { localStorage.setItem('kagami.best', JSON.stringify([100, 97, 94, 91, 84, 90, 88, 79, 92])); localStorage.setItem('kagami.lang', JSON.stringify(lang)); }, lang);
  await p.goto('http://localhost/'); await p.waitForSelector('body[data-screen=title]');
  const got = await p.evaluate(() => document.getElementById('lang').value);
  if (got !== lang) throw new Error(`${lang} ではなく ${got} で開いた`);
  return p;
}
// n 個、直下の段から off ずらして落とす。落とし終わったら次が揺れ始めるところまで進める
const drop = (p, offs) => p.evaluate(offs => {
  const g = __kagami.world, cv = document.querySelector('canvas');
  for (const off of offs) {
    const aim = () => { const n = g.pieces.length; return Math.abs(g.held.x - (n ? g.pieces[n - 1].body.position.x : 0) - off) < 2.5; };
    for (let i = 0; i < 3000 && !(g.state === 'aim' && aim()); i++) g.step();
    cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, isPrimary: true }));
    for (let i = 0; i < 600 && g.state === 'fall'; i++) g.step();
  }
}, offs);
const swing = (p, x) => p.evaluate(x => { const g = __kagami.world; for (let i = 0; i < 900 && Math.abs(g.held.x - x) > 3; i++) g.step(); }, x);

async function shoot(b, code) {
  const dir = path.join(OUT, code), sh = path.join(dir, 'screenshots');
  fs.rmSync(sh, { recursive: true, force: true }); fs.mkdirSync(sh, { recursive: true });
  const p = await open(b, CODES[code], 360, 640, 3);
  const shot = n => p.screenshot({ path: `${sh}/${n}.jpg`, type: 'jpeg', quality: 90 });
  const stage = n => p.evaluate(n => document.querySelectorAll('#stages button')[n].click(), n);
  const toSelect = () => p.evaluate(() => { document.getElementById('pause-open').click(); document.getElementById('p-stages').click(); });
  const still = ms => p.waitForTimeout(ms);
  await p.tap('#play');
  await stage(3); await drop(p, [0, 0]); await still(1200); await drop(p, [0]); await swing(p, 70); await still(260); await shot('1-perfect');
  await toSelect(); await stage(7); await drop(p, [0, 0, 0, 0]); await swing(p, -80); await still(2600); await swing(p, -60); await still(60); await shot('3-gourd');
  await toSelect(); await stage(4); await drop(p, [0, 6]); await still(1200); await drop(p, [58]);
  await p.waitForFunction(() => __kagami.world.state === 'fail'); await still(420); await shot('4-collapse');
  await p.waitForSelector('body[data-screen=result]'); await p.tap('#r-stages'); await p.waitForSelector('body[data-screen=select]'); await still(700); await shot('6-stages');
  await stage(9); await drop(p, Array(10).fill(0)); await still(2600); await swing(p, 45); await still(60); await shot('5-orange');
  await drop(p, [0]); await p.waitForSelector('body[data-screen=result]'); await still(1800); await shot('2-complete');
  await p.context().close();

  const f = await open(b, CODES[code], 1024, 500, 1);
  await f.addStyleTag({ content: `.lang,.actions{display:none!important}
    #title{justify-content:center;align-items:flex-start!important}
    #title h1{margin:0;margin-inline-start:60px;width:440px;text-align:start;line-height:1.25}
    canvas{translate:230px 0;scale:1.5;transform-origin:50% 62%}[dir=rtl] canvas{translate:-230px 0}` });
  await f.evaluate(() => { const h = document.querySelector('#title h1'); let s = 80; do h.style.fontSize = --s + 'px'; while (s > 30 && (h.scrollWidth > 441 || h.offsetHeight > 300)); });
  await f.waitForTimeout(400); await f.screenshot({ path: `${dir}/feature-graphic.png` });
  await f.context().close();
}
(async () => {
  const b = await chromium.launch(), rest = [...list];
  await Promise.all([1, 2, 3, 4].map(async () => { while (rest.length) { const c = rest.shift(); await shoot(b, c); console.log(c); } }));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
