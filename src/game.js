(function () {
  const M = window.Matter, { LANGS, RTL, detect } = window.I18N, K = window.Kagami, Sound = window.Sound, Ads = window.Ads;
  const { STAGES, createWorld, mochiHeight, blossoms } = K;
  const URL_ = 'https://techgym.jp/column/claude-code-game-kagamimochi/';
  const $ = id => document.getElementById(id);
  const body = document.body, cv = $('view'), c = cv.getContext('2d', { alpha: false });
  const hasMouse = !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) && matchMedia('(hover:hover) and (pointer:fine)').matches;
  const native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const plugin = n => (native && window.Capacitor.Plugins ? window.Capacitor.Plugins[n] : null);
  const MAX_REDO = 5, OFFER_MS = 7000;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- 保存 ----------
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem('kagami.' + k)); return v ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('kagami.' + k, JSON.stringify(v)); } catch (e) { /* 保存できない環境 */ } },
  };
  let best = store.get('best', []);
  if (!Array.isArray(best)) best = [];
  const unlocked = () => { let n = 0; while (n < STAGES.length - 1 && best[n] > 0) n++; return n; };

  // ---------- 言語 ----------
  let lang = store.get('lang', null);
  if (!LANGS[lang]) lang = detect(navigator.languages || [navigator.language]);
  const t = (k, v) => LANGS[lang][k].replace(/\{(\w)\}/g, (_, x) => v[x]);
  const flower = got => `<svg class="${got ? 'got' : ''}" viewBox="0 0 24 24">${[0, 72, 144, 216, 288].map(a => `<circle cx="12" cy="6.4" r="5" transform="rotate(${a} 12 12)"/>`).join('')}</svg>`;
  const flowers = n => `<span class="flowers">${[1, 2, 3].map(i => flower(i <= n)).join('')}</span>`;

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL.includes(lang) ? 'rtl' : 'ltr';
    document.title = t('title');
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
    document.querySelectorAll('[data-a]').forEach(e => e.setAttribute('aria-label', t(e.dataset.a)));
    $('privacy').href = lang === 'ja' ? 'https://techgym.jp/privacy-policy/' : 'https://techgym.jp/privacy-policy-en/';
    $('how-drop').textContent = t(hasMouse ? 'click' : 'tap');
  }
  $('lang').innerHTML = Object.keys(LANGS).map(k => `<option value="${k}">${LANGS[k].name}</option>`).join('');
  $('lang').value = lang;
  $('lang').onchange = e => { lang = e.target.value; store.set('lang', lang); applyLang(); };
  applyLang();

  // ---------- 画面 ----------
  let screen = 'loading', g = null, stage = 0, result = null, resultAt = 0, redos = 0;
  const PLAYING = ['game', 'pause', 'offer', 'result'];   // 盤面を残しておく画面
  // sy: 台の上面の画面 y / s: 拡大率
  const cam = { s: 1, sy: 0, cx: 0, ready: false };
  let W = 0, H = 0, dpr = 1, maxDpr = hasMouse ? 2 : 1.5, dirty = true;

  function show(name) {
    screen = name; body.dataset.screen = name; dirty = true;
    if (!PLAYING.includes(name)) { g = null; cam.ready = false; }
    Ads.setBanner(['title', 'how', 'select', 'pause', 'result'].includes(name));
    wake();
  }
  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, maxDpr);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cam.ready = false; dirty = true; wake();
  }

  // ---------- 読み込み（画像と音がすべてそろってからタイトルへ） ----------
  const SIZES = [84, 108, 130, 150], img = {};
  const files = ['bg', 'stand', 'daidai', ...SIZES.map(w => 'mochi' + w)];
  const loadImage = n => new Promise((ok, ng) => {
    const i = new Image();
    i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => { img[n] = i; ok(); });
    i.onerror = () => ng(new Error(n));
    i.src = `img/${n}.webp`;
  });
  const retry = (f, n = 3) => f().catch(e => { if (n <= 1) throw e; return new Promise(r => setTimeout(r, 600)).then(() => retry(f, n - 1)); });
  async function load() {
    let done = 0; const total = files.length + Sound.names.length + 1;
    const tick = () => { $('bar').style.width = ++done / total * 100 + '%'; };
    const pics = Promise.all(files.map(n => retry(() => loadImage(n)).then(tick)));
    let bgm;
    for (const n of Sound.names) {
      Sound.prepare(n); tick();
      bgm = bgm || Sound.loadBgm('audio/bgm.mp3').then(tick);
      await new Promise(r => setTimeout(r));
    }
    await bgm;
    await pics;
    makeSoft(); show('title');
  }

  // ---------- 描画 ----------
  let soft;
  function makeSoft() {   // 影用のぼかし円を一度だけ作る
    soft = document.createElement('canvas'); soft.width = soft.height = 64;
    const x = soft.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, 'rgba(38,20,8,1)'); q.addColorStop(.55, 'rgba(38,20,8,.6)'); q.addColorStop(1, 'rgba(38,20,8,0)');
    x.fillStyle = q; x.fillRect(0, 0, 64, 64);
  }
  const shadow = (x, y, w, h, a, ang = 0) => {
    if (a <= 0.01) return;
    c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha = a;
    c.drawImage(soft, -w / 2, -h / 2, w, h); c.restore();
  };
  const nearest = w => SIZES.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a);
  function sprite(p, x, y, ang, sq) {
    c.save(); c.translate(x, y); c.rotate(ang);
    if (sq) { c.translate(0, p.h / 2); c.scale(1 + sq * .6, 1 - sq); c.translate(0, -p.h / 2); }
    if (p.kind === 'daidai') c.drawImage(img.daidai, -40, -46, 80, 80);
    else c.drawImage(img['mochi' + nearest(p.w)], -p.w * .56, -p.h * .72, p.w * 1.12, p.h * 1.44);
    c.restore();
  }

  const wideShort = matchMedia('(max-height:500px) and (orientation:landscape)');   // CSS と同じ条件
  function target() { return { cx: W / 2, ...frameFor() }; }
  function frameFor() {
    if (['game', 'pause'].includes(screen) && !(g && g.state === 'clear')) {
      const s = Math.min(W / 360, H / 620, 1.6);
      const y = g ? Math.min(g.top(), 0) - 165 : -165;
      return { s, sy: g && g.state === 'fail' ? H * .72 : Math.max(H * .78, H * .27 - y * s) };
    }
    if (screen === 'result' || screen === 'offer') {
      const side = wideShort.matches;   // 背の低い横画面では、パネルを右、塔を左に置く
      const sheet = side ? 0 : $(screen).querySelector('.sheet').offsetHeight;
      const top = result.ok ? -g.top() + 40 : 130, room = H - sheet;
      const s = clamp((room - 24) / (top + 88), Math.max(W / 2400, .3), Math.min((side ? W / 2 : W) / (result.ok ? 300 : 440), 1.6));
      return { s, cx: side ? W / 4 : W / 2, sy: room - 86 * s };
    }
    const s = Math.max(Math.min(W / 270, H * .36 / 170), W / 2400);
    return { s, sy: H * .66 };
  }

  const title = [150, 108].map(w => ({ kind: 'mochi', w, h: mochiHeight(w) }));
  title.push({ kind: 'daidai', w: 50, h: 46.5 });

  function draw() {
    const { s, sy, cx } = cam, k = s * dpr;
    c.setTransform(k, 0, 0, k, cx * dpr, sy * dpr);
    // 背景は見えている範囲だけを切り出す
    const x0 = clamp(-cx / s, -1200, 1200), x1 = clamp((W - cx) / s, -1200, 1200), y0 = clamp(-sy / s, -980, 420), y1 = clamp((H - sy) / s, -980, 420);
    if (W / s > 2400 || (H - sy) / s > 420 || sy / s > 980) { c.fillStyle = '#4a3420'; c.fillRect(-W / s, -sy / s, W * 2 / s, H / s); }
    const u = img.bg.width / 2400;
    c.drawImage(img.bg, (x0 + 1200) * u, (y0 + 980) * u, (x1 - x0) * u, (y1 - y0) * u, x0, y0, x1 - x0, y1 - y0);
    c.drawImage(img.stand, -190, -60, 380, 210);

    if (!g) {
      let y = 0;
      title.forEach((p, i) => {
        shadow(0, y - 2, (i ? Math.min(p.w, title[i - 1].w) : p.w) * 1.02, i ? 15 : 22, .6);
        sprite(p, 0, y - p.h / 2, 0); y -= p.h;
      });
      return;
    }
    g.pieces.forEach((p, i) => {
      const b = p.body.position, a = p.body.angle, below = g.pieces[i - 1];
      const bx = b.x - Math.sin(a) * p.h / 2, by = b.y + Math.cos(a) * p.h / 2;
      if (g.state !== 'fail') {
        const base = below ? below.body.position.y - below.h / 2 : 0, gap = Math.max(0, base - by);
        const lx = below ? below.body.position.x - below.w / 2 : -100, rx = below ? below.body.position.x + below.w / 2 : 100;
        const l = Math.max(bx - p.w / 2, lx), r = Math.min(bx + p.w / 2, rx);
        if (r > l) shadow((l + r) / 2, base - 2, (r - l) * 1.02, i ? 15 : 22, .6 * clamp(1 - gap / 170, .1, 1), below ? below.body.angle : 0);
      } else if (b.y > -20) shadow(b.x, K.FLOOR + 2, p.w * 1.15, 24, .45 * clamp(1 - (K.FLOOR - by) / 90, 0, 1));
      p.sq = p.sq || 0;
      sprite(p, b.x, b.y, a, p.sq);
    });
    if (g.held) {
      const p = g.held, top = -sy / s;
      // 紅白の水引で吊る
      c.lineWidth = 3.4; c.strokeStyle = '#f3eee4'; c.beginPath(); c.moveTo(p.x, top); c.lineTo(p.x, p.y - p.h * .4); c.stroke();
      c.strokeStyle = '#b3211c'; c.setLineDash([7, 7]); c.stroke(); c.setLineDash([]);
      sprite(p, p.x, p.y, 0);
    }
    if (g.state === 'hold') {
      const b = g.pieces[g.pieces.length - 1].body.position;
      c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.95)'; c.beginPath();
      c.arc(b.x, b.y, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - g.holdLeft / K.HOLD)); c.stroke(); c.lineCap = 'butt';
    }
  }

  // ---------- 進行 ----------
  let raf = 0, last = 0, acc = 0, slow = 0, frames = 0;
  function wake() { if (!raf) { raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    if (screen === 'loading') return;
    const dt = last ? Math.min(now - last, 100) : 16.7; last = now;
    // 重い端末では解像度を下げる
    if (screen === 'game') {
      frames++; if (dt > 24) slow++;
      if (frames >= 90) {
        if (slow > 30 && dpr > 1) { maxDpr = Math.max(1, dpr - .5); const keep = { ...cam }; resize(); Object.assign(cam, keep); }
        frames = slow = 0;
      }
    }
    if (g && screen !== 'pause') {
      acc = Math.min(acc + dt, 67);
      while (acc >= 16.6) {
        acc -= 16.667; g.step();
        for (const p of g.pieces) if (p.sq || p.sv) { p.sv = (p.sv || 0) * .8 - p.sq * .22; p.sq += p.sv; if (Math.abs(p.sq) + Math.abs(p.sv) < .002) p.sq = p.sv = 0; }
        g.events.splice(0).forEach(onEvent);
      }
    }
    if (resultAt && now >= resultAt) { resultAt = 0; if (!result.ok && canRedo()) openOffer(); else openResult(); }
    const to = target(), e = cam.ready ? 1 - Math.pow(.92, dt / 16.7) : 1;
    cam.s += (to.s - cam.s) * e; cam.sy += (to.sy - cam.sy) * e; cam.cx += (to.cx - cam.cx) * e; cam.ready = true;
    draw(); dirty = false;
    // 動くものがない画面ではループを止めて電池を節約する
    const still = !g || screen === 'pause' || (screen === 'result' && now > idleAt);
    if (!still || dirty) wake();
  }
  let idleAt = 0;

  function start(n) {
    stage = clamp(n, 0, STAGES.length - 1);
    show('game'); g = createWorld(M, stage); resultAt = 0; result = null; acc = 0; redos = 0;
    $('stage-name').textContent = stageName(stage);
    $('hint').textContent = stage === 0 ? t(hasMouse ? 'click' : 'tap') : '';
    $('praise').className = '';
    queue();
  }
  const stageName = i => `${t('stage', { n: i + 1 })}　${LANGS[lang].names[i]}`;
  function queue() {
    const rest = g.queue.slice(g.pieces.length), k = Math.min(.2, (Math.min(W, 420) - 220) / rest.reduce((a, p) => a + p.w + 12, 0));   // 多いときは縮めて 1 列に収める
    $('queue').innerHTML = rest.map(p => p.kind === 'daidai'
      ? '<img src="img/daidai.webp" width="22" height="22" alt="">'
      : `<img src="img/mochi${nearest(p.w)}.webp" width="${Math.round(p.w * k)}" height="${Math.round(p.h * k * 1.35)}" alt="">`).join('');
  }
  function drop() {
    if (!g || screen !== 'game') return;
    if (g.drop()) { $('hint').textContent = ''; queue(); Sound.play('drop'); }
  }
  function onEvent(e) {
    if (e.type === 'land') {
      const p = g.pieces[e.index]; p.sq = 0; p.sv = p.kind === 'mochi' ? .07 : .02;
      Sound.play(e.kind === 'daidai' ? 'orange' : 'land');
      const word = e.offset < 5 ? 'perfect' : e.offset < 14 ? 'good' : '';
      if (word) {
        Sound.play('note' + Math.min(e.index, 10), word === 'perfect' ? 1 : .55);
        const el = $('praise'); el.textContent = t(word); el.className = ''; void el.offsetWidth; el.className = 'pop';
        // 次のお餅（塔の 165 上）と塔の間に出す
        const to = target(); el.style.top = to.sy + (g.top() - 72) * to.s + 'px';
      }
      if (navigator.vibrate) navigator.vibrate(12);
    } else if (e.type === 'fail') {
      Sound.play('fail'); if (navigator.vibrate) navigator.vibrate([40, 40, 80]);
      result = { ok: false }; resultAt = performance.now() + 2200;
    } else if (e.type === 'clear') {
      Sound.play('clear');
      result = { ok: true, neat: e.neat };
      best[stage] = Math.max(best[stage] || 0, Math.max(1, e.neat)); store.set('best', best);
      resultAt = performance.now() + 700;
    }
  }
  // ---------- 広告を見て最後の 1 つをやり直す（アプリだけ） ----------
  let offerTimer = 0;
  const canRedo = () => redos < MAX_REDO && Ads.rewardReady;
  function openOffer() {
    show('offer');
    $('o-time').getAnimations().forEach(a => a.cancel());
    $('o-time').animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: OFFER_MS, fill: 'forwards' });
    offerTimer = setTimeout(openResult, OFFER_MS);
  }
  async function redo() {
    if (screen !== 'offer' || busy) return;
    clearTimeout(offerTimer); busy = true;
    const got = await Ads.showRewarded();
    busy = false;
    if (got !== 'rewarded' || !g.undo()) return openResult();
    redos++; result = null; show('game'); queue();
  }
  function skipRedo() { if (screen === 'offer' && !busy) { clearTimeout(offerTimer); openResult(); } }

  // 全画面広告をはさんでから次へ進む（Web 版ではそのまま進む）
  let busy = false;
  async function viaAd(next) {
    if (busy) return;
    busy = true;
    try { await Ads.showInterstitial(); } finally { busy = false; }
    next();
  }
  function pause() { if (screen === 'game' && g && g.state !== 'fail' && g.state !== 'clear') show('pause'); }

  function openResult() {
    const ok = result.ok, lastStage = stage === STAGES.length - 1;
    $('result').querySelector('.sheet').classList.toggle('failed', !ok);
    $('r-title').textContent = t(ok ? (lastStage ? 'all' : 'clear') : 'fail');
    if (ok) { $('r-flowers').innerHTML = flowers(blossoms(result.neat)); $('r-neat').textContent = result.neat + '%'; }
    $('r-redo').textContent = redos ? t('redone', { r: redos }) : '';
    $('r-main').textContent = t(!ok ? 'retry' : lastStage ? 'select' : 'next');
    $('r-stages').hidden = ok && lastStage;
    idleAt = performance.now() + 2500;
    show('result');
  }
  function openSelect() {
    const n = unlocked();
    $('stages').innerHTML = STAGES.map((_, i) =>
      `<button data-n="${i}" class="${i === n ? 'now' : ''}" aria-label="${stageName(i)}" ${i > n ? 'disabled' : ''}>${i + 1}${flowers(best[i] ? blossoms(best[i]) : 0)}</button>`).join('');
    show('select');
  }

  let toastTimer;
  function toast(s) { const e = $('toast'); e.textContent = s; e.className = 'show'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { e.className = ''; }, 1800); }
  async function share() {
    const text = `${t(result.ok ? 'shareClear' : 'shareFail', { n: stage + 1, p: result.neat })}${redos ? ` (${t('redone', { r: redos })})` : ''}\n${t('title')}`;
    if (plugin('Share')) {
      try { await plugin('Share').share({ text, url: URL_ }); } catch (e) { /* 閉じただけ */ }
      return;
    }
    if (navigator.share) {
      try { await navigator.share({ text, url: URL_ }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const all = `${text}\n${URL_}`;
    try { await navigator.clipboard.writeText(all); }
    catch (e) {
      const a = document.createElement('textarea'); a.value = all; a.style.cssText = 'position:fixed;opacity:0'; body.append(a);
      a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) return;
    }
    toast(t('copied'));
  }

  // ---------- 操作 ----------
  const on = (id, f) => { $(id).onclick = () => { Sound.play('tap'); f(); }; };
  on('play', openSelect); on('how-open', () => show('how')); on('pause-open', pause);
  on('p-resume', () => viaAd(() => show('game'))); on('p-stages', () => viaAd(openSelect));
  on('o-redo', redo); on('o-skip', skipRedo);
  on('share', share); on('r-again', () => viaAd(() => start(stage))); on('r-stages', () => viaAd(openSelect));
  on('r-main', () => { const next = result.ok ? stage + 1 : stage; viaAd(() => (next < STAGES.length ? start(next) : openSelect())); });
  document.querySelectorAll('.home').forEach(b => { b.onclick = () => { Sound.play('tap'); if (screen === 'how') viaAd(() => show('title')); else show('title'); }; });
  $('stages').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) { Sound.play('tap'); viaAd(() => start(+b.dataset.n)); } };
  const setMute = m => { Sound.muted = m; body.classList.toggle('muted', m); $('mute').setAttribute('aria-pressed', String(m)); };
  $('mute').onclick = () => { setMute(!Sound.muted); store.set('mute', Sound.muted); Sound.play('tap'); };
  setMute(store.get('mute', false) === true);

  ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(n => addEventListener(n, () => Sound.unlock(), { passive: true, capture: true }));
  addEventListener('pointerdown', e => { if (e.button === 0 && e.isPrimary && !e.target.closest('button,select')) drop(); });
  addEventListener('keydown', e => {
    if (screen !== 'game' || e.repeat) return;
    if (e.code === 'Escape') return pause();
    if ((e.code === 'Space' || e.code === 'Enter') && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); drop(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.sleep(); } else { Sound.unlock(); last = 0; wake(); } });
  document.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('resize', resize);
  resize();
  load().catch(() => { $('loading').innerHTML = '<button onclick="location.reload()">↻</button>'; });
  if (native) {
    body.classList.add('app');
    $('version').textContent = window.APP_VERSION;
    Ads.initDone.then(() => { $('adset').hidden = !Ads.privacyOptionsRequired; });
    $('adset').onclick = () => Ads.showPrivacyOptions();
    // 戻るボタン：プレイ中はポーズ、途中の画面では 1 つ戻り、タイトルと結果画面では終了
    plugin('App').addListener('backButton', () => {
      if (busy) return;
      if (screen === 'game') pause();
      else if (screen === 'pause') $('p-resume').click();
      else if (screen === 'offer') skipRedo();
      else if (screen === 'how') viaAd(() => show('title'));
      else if (screen === 'select') show('title');
      else plugin('App').exitApp();
    });
  }
  window.__kagami = { get world() { return g; } }; // @web-only（動作確認・撮影用。アプリには入れない）
})();
