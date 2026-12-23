// 物理とルール。描画には依存しないので Node からもテストできる。
// 座標: 三方（台）の上面が y=0、上がマイナス。
(function (root) {
  const STAGES = [
    { name: 'はじめての二段', mochi: [150, 108], speed: 1.6 },
    { name: '欲ばり三段', mochi: [150, 122, 92], speed: 1.8 },
    { name: '四段のすえひろ', mochi: [150, 126, 104, 82], speed: 2.0 },
    { name: 'おなじ顔', mochi: [116, 116, 116, 116], speed: 2.2 },
    { name: 'さかさ餅', mochi: [92, 112, 134], speed: 2.0 },
    { name: 'でこぼこ', mochi: [146, 90, 138, 84], speed: 2.3 },
    { name: '六段がさね', mochi: [146, 134, 122, 110, 98, 84], speed: 2.5 },
    { name: 'ひょうたん', mochi: [134, 104, 84, 104, 130], speed: 2.4 },
    { name: '小餅の塔', mochi: [92, 90, 88, 86, 84, 82, 80], speed: 2.4 },
    { name: '天までとどけ', mochi: [150, 142, 134, 126, 118, 110, 102, 94, 86, 78], speed: 2.8 },
  ];
  const RANGE = 125, GAP = 165, FLOOR = 74, STAND = 200, HOLD = 120, DAIDAI = 25;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mochiHeight = w => 24 + w * 0.14;

  // 中央が平らで左右が丸い、つぶれたお餅の輪郭
  function mochiShape(w, h) {
    const flat = w * 0.33, rx = w / 2 - flat, pts = [];
    for (const [cx, from] of [[flat, -90], [-flat, 90]])
      for (let i = 0; i <= 8; i++) {
        const a = (from + i * 22.5) * Math.PI / 180;
        pts.push({ x: cx + Math.cos(a) * rx, y: Math.sin(a) * h / 2 });
      }
    return pts;
  }
  // 底だけ少し平らな橙
  function daidaiShape(r) {
    const pts = [];
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2;
      pts.push({ x: Math.cos(a) * r, y: Math.min(Math.sin(a) * r, r * 0.86) });
    }
    return pts;
  }

  function createWorld(M, stageIndex) {
    const stage = STAGES[stageIndex];
    const engine = M.Engine.create({ positionIterations: 12, velocityIterations: 10 });
    const fixed = { isStatic: true, friction: 1, frictionStatic: 4 };
    M.Composite.add(engine.world, [
      M.Bodies.rectangle(0, FLOOR / 2, STAND, FLOOR, fixed),
      M.Bodies.rectangle(0, FLOOR + 100, 6000, 200, fixed),
    ]);
    const queue = stage.mochi.map(w => ({ kind: 'mochi', w, h: mochiHeight(w) }));
    queue.push({ kind: 'daidai', w: DAIDAI * 2, h: DAIDAI * 1.86 });

    const g = {
      stage, stageIndex, total: queue.length, pieces: [], held: null,
      state: 'aim', // aim -> fall -> aim ... -> hold -> clear / fail
      tick: 0, wait: 0, calm: 0, holdLeft: HOLD, events: [],
    };
    const top = () => g.pieces.length ? Math.min(...g.pieces.map(p => p.body.bounds.min.y)) : 0;
    const emit = (type, data) => g.events.push(Object.assign({ type }, data));

    function hang() {
      const spec = queue[g.pieces.length];
      const side = g.pieces.length % 2 ? 1 : -1;
      g.held = Object.assign({ phase: side, x: side * RANGE, y: Math.min(top(), 0) - GAP, dir: -side }, spec);
      g.state = 'aim';
    }

    // 落とす直前の配置。崩壊したとき undo() でここへ戻す
    let before = null;
    function undo() {
      if (g.state !== 'fail' || !before) return false;
      M.Composite.remove(engine.world, g.pieces.pop().body);
      g.pieces.forEach((p, i) => {
        const b = p.body, s = before[i];
        b.friction = 0.9; b.frictionStatic = 3;
        M.Body.setPosition(b, { x: s.x, y: s.y }); M.Body.setAngle(b, s.a);
        M.Body.setVelocity(b, { x: 0, y: 0 }); M.Body.setAngularVelocity(b, 0);
      });
      before = null; g.holdLeft = HOLD; g.events.length = 0;
      hang();
      return true;
    }

    function drop() {
      if (g.state !== 'aim') return false;
      before = g.pieces.map(({ body: b }) => ({ x: b.position.x, y: b.position.y, a: b.angle }));
      const { kind, w, h, x, y } = g.held;
      const shape = kind === 'mochi' ? mochiShape(w, h) : daidaiShape(DAIDAI);
      const body = M.Bodies.fromVertices(x, y, [shape], {
        friction: 0.9, frictionStatic: 3, frictionAir: 0.012, restitution: 0,
        density: 0.001, slop: 0.04,
      });
      M.Composite.add(engine.world, body);
      g.pieces.push({ kind, w, h, body, landed: false });
      g.held = null; g.state = 'fall'; g.wait = 0; g.calm = 0;
      emit('drop');
      return true;
    }

    // 直下の段との中心のずれ
    const offset = i => {
      const p = g.pieces[i].body.position;
      return Math.abs(p.x - (i ? g.pieces[i - 1].body.position.x : 0));
    };

    function fail() {
      g.state = 'fail'; g.held = null;
      // ひとつ落ちたら全部崩壊
      g.pieces.forEach((p, i) => {
        const s = i % 2 ? 1 : -1;
        M.Body.setVelocity(p.body, { x: s * (1.2 + i * 0.18), y: -2 - i * 0.4 });
        M.Body.setAngularVelocity(p.body, s * 0.07);
      });
      emit('fail');
    }

    function fallen() {
      return g.pieces.some((p, i) => {
        const y = p.body.position.y;
        if (y > -4 || Math.abs(p.body.angle) > 1.1) return true;
        return i > 0 && y > g.pieces[i - 1].body.position.y - 8;
      });
    }

    function neatness() {
      const n = g.pieces.map((p, i) => {
        const shift = Math.max(0, offset(i) - 2) / (p.w * 0.42);
        return clamp(1 - shift - Math.abs(p.body.angle) * 1.2, 0, 1);
      });
      return Math.round(n.reduce((a, b) => a + b, 0) / n.length * 100);
    }

    M.Events.on(engine, 'collisionStart', () => {
      const p = g.pieces[g.pieces.length - 1];
      if (!p || p.landed || g.state !== 'fall') return;
      if (!M.Query.collides(p.body, M.Composite.allBodies(engine.world).filter(b => b !== p.body)).length) return;
      p.landed = true;
      emit('land', { index: g.pieces.length - 1, kind: p.kind, offset: offset(g.pieces.length - 1) });
    });

    // 1/60 秒進める
    function step() {
      g.tick++;
      if (g.held) {
        const h = g.held;
        h.x += h.dir * stage.speed;
        if (Math.abs(h.x) >= RANGE) { h.x = clamp(h.x, -RANGE, RANGE); h.dir = -Math.sign(h.x); }
        const goal = Math.min(top(), 0) - GAP;
        h.y += (goal - h.y) * 0.1;
      }
      M.Engine.update(engine, 1000 / 60);
      if (g.state === 'fail') {
        // 台に残ったものも必ず滑り落とし、床に着いたら止まるようにする
        g.pieces.forEach((p, i) => {
          const b = p.body, on = b.position.y < 30;
          b.friction = on ? 0.02 : 0.7; b.frictionStatic = on ? 0.02 : 1;
          if (on && Math.abs(b.position.x) < STAND / 2 + 60) {
            const dir = Math.abs(b.position.x) > 20 ? Math.sign(b.position.x) : i % 2 ? 1 : -1;
            if (b.velocity.x * dir < 1.8) M.Body.setVelocity(b, { x: b.velocity.x + dir * 0.25, y: b.velocity.y });
          }
        });
        return;
      }
      if (g.state === 'clear') return;
      if (g.pieces.length && fallen()) return fail();
      const moving = g.pieces.some(p => p.body.speed > 0.35 || Math.abs(p.body.angularVelocity) > 0.006);
      if (g.state === 'fall') {
        g.wait++;
        g.calm = moving ? 0 : g.calm + 1;
        if (g.pieces[g.pieces.length - 1].landed && (g.calm > 16 || g.wait > 240)) {
          if (g.pieces.length === g.total) { g.state = 'hold'; emit('hold'); }
          else hang();
        }
      } else if (g.state === 'hold') {
        // 橙がのったまま 2 秒静止で完成
        g.holdLeft = moving ? HOLD : g.holdLeft - 1;
        if (g.holdLeft <= 0) { g.state = 'clear'; emit('clear', { neat: neatness() }); }
      }
    }

    hang();
    return Object.assign(g, { step, drop, undo, top, neatness, queue });
  }

  const blossoms = neat => neat >= 88 ? 3 : neat >= 70 ? 2 : 1;
  const api = { STAGES, createWorld, mochiHeight, blossoms, DAIDAI, FLOOR, STAND, HOLD };
  if (typeof module !== 'undefined') module.exports = api; else root.Kagami = api;
})(typeof self !== 'undefined' ? self : this);
