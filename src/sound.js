// 効果音は読み込み中にすべて波形まで作っておき、再生時は鳴らすだけにする
(function () {
  const RATE = 32000;
  const BGM_VOL = 0.4;
  let ctx = null, held = false, muted = false, bgm = null;
  const bufs = {};

  const make = (sec, fn) => {
    const n = Math.floor(sec * RATE), a = new Float32Array(n);
    fn(a, n);
    for (let i = 0, f = Math.min(400, n); i < f; i++) a[n - 1 - i] *= i / f;
    return a;
  };
  // 箏のような撥弦音（Karplus-Strong）
  const pluck = (a, at, hz, vol) => {
    const p = Math.round(RATE / hz), line = new Float32Array(p);
    let last = 0;
    for (let i = 0; i < p; i++) line[i] = last = last * 0.45 + (Math.random() * 2 - 1) * 0.55;
    for (let i = Math.floor(at * RATE), j = 0; i < a.length; i++, j++) {
      const k = j % p, v = line[k];
      a[i] += v * vol;
      line[k] = (v + line[(k + 1) % p]) * 0.4985;
    }
  };
  // やわらかい餅が当たる低い音と、ぺたっという高めの音
  const thud = (a, at, hz, vol) => {
    let ph = 0, lp = 0;
    for (let i = Math.floor(at * RATE), j = 0; i < a.length; i++, j++) {
      const t = j / RATE;
      ph += (hz + hz * 1.6 * Math.exp(-t * 45)) / RATE * Math.PI * 2;
      lp += ((Math.random() * 2 - 1) - lp) * 0.22;
      a[i] += (Math.sin(ph) * Math.exp(-t * 20) + lp * 0.9 * Math.exp(-t * 60)) * vol;
    }
  };
  const SCALE = [293.7, 311.1, 392, 440, 466.2, 587.3, 622.3, 784, 880, 932.3, 1174.7];
  const RECIPES = {
    tap: () => make(0.12, a => { for (let i = 0; i < a.length; i++) { const t = i / RATE; a[i] = Math.sin(t * 5200) * Math.exp(-t * 70) * 0.35; } }),
    drop: () => make(0.22, a => { let l = 0; for (let i = 0; i < a.length; i++) { const t = i / a.length; l += ((Math.random() * 2 - 1) - l) * 0.08; a[i] = l * Math.sin(t * Math.PI) * 0.5; } }),
    land: () => make(0.4, a => thud(a, 0, 78, 0.8)),
    orange: () => make(0.35, a => thud(a, 0, 150, 0.6)),
    fail: () => make(1.6, a => { [0, 0.16, 0.3, 0.41, 0.6, 0.78].forEach((t, i) => thud(a, t, 88 - i * 5, 0.6 - i * 0.06)); pluck(a, 0.05, 146.8, 0.35); pluck(a, 0.3, 138.6, 0.35); }),
    clear: () => make(3, a => { [0, 2, 3, 5, 7, 8, 10].forEach((n, i) => pluck(a, i * 0.11, SCALE[n], 0.38)); [293.7, 440, 587.3].forEach(h => pluck(a, 0.95, h, 0.35)); }),
  };
  SCALE.forEach((hz, i) => { RECIPES['note' + i] = () => make(1.3, a => pluck(a, 0, hz, 0.5)); });

  window.Sound = {
    names: Object.keys(RECIPES),
    prepare(name) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        ctx = ctx || new AC({ latencyHint: 'interactive' });
        const data = RECIPES[name](), b = ctx.createBuffer(1, data.length, RATE);
        b.getChannelData(0).set(data);
        bufs[name] = b;
      } catch (e) { /* 音なしで続ける */ }
    },
    // BGM。先に再生予約しておくと、最初のタップで ctx が動き出したときに鳴り始める
    async loadBgm(url) {
      if (!ctx) return;
      try {
        const r = await fetch(url);
        if (!r.ok) return;
        const data = await r.arrayBuffer();
        const buffer = await new Promise((ok, ng) => ctx.decodeAudioData(data, ok, ng));
        bgm = ctx.createGain(); bgm.gain.value = muted ? 0 : BGM_VOL; bgm.connect(ctx.destination);
        const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.connect(bgm); s.start();
      } catch (e) { /* BGM なしで続ける */ }
    },
    get bgmReady() { return !!bgm; },
    hold(on) { held = on; if (on) this.sleep(); else this.unlock(); },
    unlock() { if (!held && !document.hidden && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); },
    sleep() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
    play(name, vol = 1) {
      if (muted || !ctx || !bufs[name] || ctx.state !== 'running') return;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = bufs[name]; g.gain.value = vol;
      s.connect(g).connect(ctx.destination); s.start();
    },
    get muted() { return muted; }, set muted(v) { muted = v; if (bgm) bgm.gain.value = v ? 0 : BGM_VOL; },
  };
})();
