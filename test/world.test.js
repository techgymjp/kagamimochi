// node --test
const test = require('node:test');
const assert = require('node:assert');
const M = require('../vendor/matter.min.js');
const { STAGES, createWorld } = require('../src/world.js');

// aim(i): i 段目を、直下の段の中心からどれだけずらして落とすか
function play(stage, aim) {
  const g = createWorld(M, stage);
  for (let t = 0; t < 30000 && g.state !== 'clear' && g.state !== 'fail'; t++) {
    if (g.state === 'aim') {
      const n = g.pieces.length;
      const x = (n ? g.pieces[n - 1].body.position.x : 0) + aim(n);
      if (Math.abs(g.held.x - x) <= g.stage.speed / 2 + 0.01) g.drop();
    }
    g.step();
  }
  return g;
}

STAGES.forEach((s, i) => {
  test(`${s.name}: まっすぐ積めば完成する`, () => {
    const g = play(i, () => 0);
    assert.equal(g.state, 'clear');
    assert.ok(g.neatness() >= 88, `きれい度 ${g.neatness()}`);
  });
  test(`${s.name}: 左右 8px のずれは許される`, () => {
    const g = play(i, n => (n % 2 ? 8 : -8));
    assert.equal(g.state, 'clear');
  });
});

test('大きくずらすと崩壊する', () => {
  assert.equal(play(1, n => (n === 1 ? 75 : 0)).state, 'fail');
});
test('同じ向きにずらし続けると重心が外れて崩壊する', () => {
  assert.equal(play(9, n => (n ? 22 : 0)).state, 'fail');
});
test('橙を外しても崩壊になる', () => {
  assert.equal(play(0, n => (n === 2 ? 70 : 0)).state, 'fail');
});
test('落下中は次を落とせない', () => {
  const g = createWorld(M, 0);
  assert.equal(g.drop(), true);
  assert.equal(g.drop(), false);
});
test('崩壊すると台の上には何も残らない', () => {
  for (const [stage, aim] of [[1, n => (n === 1 ? 75 : 0)], [0, n => (n === 2 ? 70 : 0)], [9, n => (n ? 22 : 0)], [3, n => (n === 3 ? -70 : 0)]]) {
    const g = play(stage, aim);
    assert.equal(g.state, 'fail');
    for (let t = 0; t < 180; t++) g.step();
    assert.ok(g.pieces.every(({ body: { position: b } }) => b.y > 20 || Math.abs(b.x) > 100), JSON.stringify(g.pieces.map(p => p.body.position)));
  }
});
