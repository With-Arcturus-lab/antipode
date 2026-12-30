// node --test tests/manual-heading.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf("  const hill = $('scene-find')");
const end = html.indexOf('  // ===== 今日のカウンター', start);
assert.ok(start >= 0 && end > start);

function setup(scene, { compassDenied = false, tut = null } = {}) {
  const listeners = {};
  const on = (name, fn) => { listeners[name] = fn; };
  const classes = new Set();
  const hill = {
    addEventListener: on, setPointerCapture() {},
    classList: { toggle: (key, show) => show ? classes.add(key) : classes.delete(key), contains: k => classes.has(k) },
  };
  const sim = {
    addEventListener: on, focus() {}, contains: el => el === sim,
    getAttribute: k => sim[k], setAttribute: (k, v) => { sim[k] = String(v); },
  };
  const elements = { 'scene-find': hill, sim, simBox: { classList: { toggle() {} } }, simDegrees: {} };
  let taps = 0;
  const ctx = {
    scene, heading: 0, gotEvent: false, compassDenied, travel: {}, tut, echoState: null,
    $: id => elements[id], addEventListener: on, document: { querySelector: () => null },
    guide: { isOpen: () => ctx.modal }, panoMetrics: () => ({ w: 720 }), chirpAt: () => taps++,
  };
  // 練習では実際の chirpAt → tutTapped を通し、音・描画・遅延処理だけを省く。
  let tutorial = '';
  if (tut) {
    tutorial = html.slice(html.indexOf('  let lastChirp ='), html.indexOf('  function hearPartner('))
      + html.slice(html.indexOf('  function tutTapped('), html.indexOf('  function tutEnd('));
    elements.swipeHint = elements.tapHint = { classList: { remove() {} } };
    ctx.document.createElement = () => ({ style: {}, animate: () => ({}) });
    ctx.document.body = { appendChild() {} };
    Object.assign(ctx, {
      performance: { now: () => 1000 }, setTimeout() {}, scenes: { after() {} }, tutSay() {}, channel: null,
      myAnimal: 'tanuki', animalVoice: () => taps++, pl: { getBoundingClientRect: () => ({}) },
    });
  }
  vm.runInNewContext(tutorial + html.slice(start, end) + '\nmanualReady = true; syncTurnControl();', ctx);
  return {
    ctx, sim, taps: () => taps, shown: () => classes.has('manual'),
    key(key) {
      let handled = false;
      listeners.keydown({ key, preventDefault() { handled = true; } });
      return handled;
    },
    pointer(type, x, id = 1) {
      listeners['pointer' + type]({ isPrimary: true, button: 0, pointerId: id, clientX: x, clientY: 50,
        target: { closest: () => null }, preventDefault() {} });
    },
  };
}

test('コンパスを拒否しても、星の子の練習ではドラッグで向きを変えられる', () => {
  const { ctx, pointer, shown } = setup('tutor', { compassDenied: true, tut: { virtual: true, stage: 'seek' } });
  assert.equal(shown(), false);
  pointer('down', 200); pointer('move', 100); pointer('up', 100);
  assert.equal(ctx.heading, 35);
});

test('拒否後の練習ではモーダル中やドラッグでは鳴かず、タップで星の子の返事に進む', () => {
  const { ctx, pointer, taps } = setup('tutor', { compassDenied: true, tut: { virtual: true, stage: 'tap' } });
  ctx.modal = true;
  pointer('down', 100); pointer('up', 100);
  ctx.modal = false;
  pointer('down', 100); pointer('move', 120); pointer('up', 120);
  assert.equal(taps(), 0);
  assert.equal(ctx.tut.stage, 'tap');
  pointer('down', 100); pointer('up', 102);
  assert.equal(taps(), 1);
  assert.equal(ctx.tut.stage, 'reply');
});

test('コンパス拒否時は通常の外・出会い・旅行で手動操作を有効にしない', () => {
  for (const scene of ['outside', 'find', 'travel']) {
    const { ctx, pointer, key, shown } = setup(scene, { compassDenied: true });
    assert.equal(ctx.turnBlocked(), true, scene);
    assert.equal(shown(), false, scene);
    assert.equal(key('ArrowRight'), false, scene);
    pointer('down', 200); pointer('move', 100); pointer('up', 100);
    assert.equal(ctx.heading, 0, scene);
  }
});

for (const scene of ['find', 'travel']) {
  test(scene + '：両端をまたぎ、ドラッグと左右キーを続けて使える', () => {
    const { ctx, key, pointer, taps, sim } = setup(scene);
    assert.equal(key('Tab'), false);
    assert.equal(key('ArrowLeft'), true);
    assert.equal(ctx.heading, 359);
    key('ArrowRight');
    assert.equal(ctx.heading, 0);
    pointer('down', 100); pointer('move', 121); pointer('up', 121);
    assert.equal(ctx.heading, 349.5);
    key('ArrowRight');
    assert.equal(ctx.heading, 350.5);
    assert.equal(sim['aria-valuetext'], '351°');
    pointer('down', 200); pointer('up', 179);
    assert.equal(ctx.heading, 1);
    assert.equal(taps(), 0);
    pointer('down', 100); pointer('up', 102);
    assert.equal(taps(), 1);
  });
}

test('別の指・キャンセル・ダイアログ・コンパスの到着で誤操作しない', () => {
  const { ctx, pointer, key, shown, taps } = setup('outside');
  pointer('down', 0); pointer('move', 20, 2); pointer('cancel', 20); pointer('up', 30);
  assert.equal(ctx.heading, 0);
  assert.equal(taps(), 0);
  ctx.modal = true;
  assert.equal(key('ArrowLeft'), false);
  ctx.modal = false;
  pointer('down', 0);
  ctx.gotEvent = true; ctx.heading = 72; ctx.syncTurnControl();
  pointer('up', 100);
  assert.equal(shown(), false);
  assert.equal(key('ArrowRight'), false);
  assert.equal(ctx.heading, 72);
});
