const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');
const script = new vm.Script(read('animals.js'), { filename: 'animals.js' });
function section(from, to) {
  const i = html.indexOf(from), j = html.indexOf(to, i);
  assert.ok(i >= 0 && j > i, from);
  return html.slice(i, j);
}
function sprite() {
  return {
    dataset: {}, style: { setProperty(k, v) { this[k] = String(v); } },
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute() {}, remove() {},
  };
}

// 実時間や通信に依存せず、任意の順で画像を読み込み、タイマーを進める。
function setup() {
  const images = new Map(), intervals = new Set(), delays = new Set();
  let now = 0;
  const ctx = vm.createContext({
    window: {}, performance: { now: () => now },
    document: { createElement: sprite, body: { appendChild() {} } },
    Image: class {
      decode() { return new Promise((ok, fail) => images.set(this.src, { ok, fail })); }
    },
    setInterval(fn, ms) { const timer = { fn, ms }; intervals.add(timer); return timer; },
    clearInterval: id => intervals.delete(id),
    setTimeout(fn, ms) { const timer = { fn, ms }; delays.add(timer); return timer; },
    clearTimeout: id => delays.delete(id),
  });
  script.runInContext(ctx);
  const animations = ctx.window.createAnimalAnimations();
  return { ctx, animations, images, intervals, delays,
    tick(t) { now = t; for (const timer of [...intervals]) timer.fn(); },
  };
}

test('7匹の並び、画像の寸法と向き、各しぐさの範囲と動物別の除外コマ', async () => {
  const { animations: a, images } = setup();
  assert.deepEqual([...a.ANIMALS], ['tanuki', 'shimaenaga', 'momonga', 'yamane', 'usagi', 'yanbaru', 'iriomote']);
  images.forEach(img => img.ok());
  await Promise.resolve();
  const el = sprite();
  const specs = { base: [126,157,504,1099], mv: [134,160,2546,1120], cm: [134,160,2680,1120], rm: [160,160,7680,1120] };
  for (const [row, animal] of a.ANIMALS.entries()) {
    for (const [key, sizes] of Object.entries(specs)) {
      a.frame(el, animal, key, 0);
      assert.equal(el.style['--r'], String(row));
      assert.deepEqual(['--cw','--ch','--sw','--sh'].map(k => el.style[k]), sizes.map(n => n + 'px'));
    }
    a.setSprite(el, animal, 'back');
    assert.equal(el.style['--c'], '3');
    for (const [key, def] of Object.entries(a.RM)) {
      const cols = a.roomCols(key, animal);
      if (!cols) continue;
      assert.ok(new Set(cols).size >= 2 && cols.every(c => Math.floor(c / 4) === def.m && c < 48));
    }
  }
  for (const animal of ['momonga', 'yamane']) {
    assert.deepEqual([...new Set(a.roomCols('window', animal))], [0, 2]);
    assert.deepEqual([...new Set(a.roomCols('snack', animal))], [8, 11]);
    assert.equal(a.roomCols('doze', animal), null);
  }
  assert.deepEqual([...a.roomCols('dance', 'tanuki')], [40, 43]);
  assert.deepEqual([...a.coffeeCols(a.CM.work)], [0, 1, 0, 3, 0, 1, 0, 2]);
  assert.deepEqual([...a.coffeeCols(a.CM.read)], [16, 16, 16, 17, 16, 16, 16, 18, 19]);
});

test('歩行を繰り返し、別の動きに切り替えると古い再生だけが止まる', () => {
  const { animations: a, intervals, tick } = setup();
  const me = sprite(), other = sprite();
  let animal = 'usagi', done = 0;
  a.play(me, () => animal, a.MV.walk, 150, true);
  for (const c of [0,1,2,3,0]) { assert.equal(me.style['--c'], String(c)); tick(); }
  a.play(other, () => 'yamane', a.IDLE_LOOP, 300, true);
  a.play(me, () => animal, [9,8], 320, false, () => done++);
  assert.deepEqual([...intervals].map(t => t.ms), [300, 320]);
  animal = 'iriomote';
  tick();
  assert.equal(me.style['--r'], '6');
  assert.equal(me.style['--c'], '8');
  assert.equal(done, 0);
  tick(); tick();
  assert.equal(done, 1);
  assert.equal(intervals.size, 1);
  a.stop(other);
  assert.equal(intervals.size, 0);
});

test('読み込みが遅くても最後に選んだコマだけを反映し、退出後は描画しない', async () => {
  const { animations: a, images, delays } = setup();
  const el = sprite(), gone = sprite();
  for (const target of [el, gone]) {
    a.setSprite(target, 'usagi', 'front');
    a.frame(target, 'usagi', 'cm', 4);
    a.frame(target, 'usagi', 'rm', 12);
    a.frame(target, 'usagi', 'rm', 13);
  }
  a.stop(gone);
  images.get('room_moves_v2.webp').ok();
  images.get('coffee_moves_v2.webp').ok();
  await Promise.resolve();
  assert.equal(el.dataset.sheet, 'rm');
  assert.equal(el.style['--c'], '13');
  assert.equal(gone.dataset.sheet, 'base');
  assert.equal(delays.size, 0);
});

test('イベント画像を取得できない間は通常の絵を残し、再取得に成功したら使える', async () => {
  const { animations: a, images } = setup();
  const sheet = { url: 'event.webp' };
  let loaded = 0;
  a.preload('ev', sheet, () => loaded++);
  images.get(sheet.url).fail();
  await Promise.resolve();
  assert.equal(a.hasSheet('ev'), false);
  a.preload('ev', sheet, () => loaded++);
  images.get(sheet.url).ok();
  await Promise.resolve();
  assert.equal(a.hasSheet('ev'), true);
  assert.equal(loaded, 1);
});

test('ハグは2匹と星の子が同期し、中断・再開しても先頭から1回だけ再生する', () => {
  const { animations: a, intervals, tick } = setup();
  const me = sprite(), you = sprite(), star = sprite();
  const start = () => a.playHug(me, you, 'momonga', 'yanbaru', star, 3600);
  start();
  assert.equal(me.style['--r'], '2');
  assert.equal(you.style['--r'], '5');
  for (const [t,c,f] of [[0,0,0],[720,1,0],[1100,3,4],[1500,2,4],[3000,1,0],[3300,0,3],[3600,0,3]]) {
    tick(t);
    assert.deepEqual([me.style['--c'], you.style['--c'], star.style['--f']], [c,c,f].map(String));
  }
  assert.equal(intervals.size, 0);
  start(); tick(4800); start();
  assert.equal(intervals.size, 1);
  assert.equal(me.style['--c'], '0');
  a.stopHug();
  assert.equal(intervals.size, 0);
});

test('自室を何度出入りしても、前の歩行・タップ・完了処理は残らない', () => {
  const { ctx, animations, intervals, delays } = setup();
  const nodes = { roomMe: sprite(), roomSpot: sprite(), roomFlip: sprite(), zzz: sprite() };
  Object.assign(ctx, { animations, $: id => nodes[id], myAnimal: 'tanuki', completed: 0 });
  vm.runInContext(section('  let wanderTimer', '  function standStill') +
    section('  let lastTap =', '  const TAP_MOVES'), ctx);
  for (let i = 0; i < 3; i++) {
    vm.runInContext(`
      playFrames([0, 1, 2, 3], 150, true);
      wanderTimer = setTimeout(() => completed++, 2000);
      later(() => completed++, 300);
      playFrames([8, 9], 300, false, () => completed++);
    `, ctx);
    assert.equal(intervals.size, 1);
    assert.equal(delays.size, 2);
    ctx.stopRoomAnimation();
    assert.equal(intervals.size, 0);
    assert.equal(delays.size, 0);
    assert.equal(ctx.completed, 0);
  }
});

test('ソファを降りる途中で退出し、同じIDで入り直しても古い動物が歩き出さない', () => {
  const { ctx, animations, intervals, delays } = setup();
  const actors = new Map();
  const a = { id: 'same', animal: 'usagi', x: 38, y: 51.5, el: sprite(), ch: sprite(), flip: sprite(), pending: new Set() };
  actors.set(a.id, a);
  Object.assign(ctx, { animations, actors, MV: animations.MV, frame: animations.frame });
  vm.runInContext(section('  function actorLater(', '  function makeActor(') +
    section('  function placeActor(', '  function actorFrames(') +
    section('  function removeActor(', '  // ===== 止まる場所'), ctx);
  ctx.moveTo(a, 60, 85);
  a.iconT = ctx.setTimeout(() => {}, 3000);
  assert.equal(delays.size, 3);
  ctx.removeActor(a.id, true);
  actors.set(a.id, { id: a.id });
  assert.equal(delays.size, 0);
  assert.equal(intervals.size, 0);
});

test('動物のスクリプトを取得できないときは再読み込みできる', () => {
  assert.match(html, /<script src="animals\.js\?v=\d+"><\/script>/);
  const button = {}, start = { querySelector: () => button };
  let reloads = 0;
  const app = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([, js]) => js.includes('window.AntipodeGeo'));
  vm.runInNewContext(app[1], {
    window: { AntipodeGeo: {}, createAntipodeAudio() {} },
    document: { getElementById: () => start },
    getComputedStyle: () => ({ display: 'none' }),
    location: { reload() { reloads++; } },
  });
  assert.match(start.innerHTML, /動物の表示に必要なファイル/);
  button.onclick();
  assert.equal(reloads, 1);
});

test('ハグ中は談話室のコマを休み、復帰時に再開し、途中で離れたら終了予約も解除する', () => {
  const { ctx, animations, intervals, delays } = setup();
  const actors = new Map([['a', { ch: sprite() }], ['b', { ch: sprite() }]]);
  const actorRest = a => animations.play(a.ch, () => 'tanuki', [0, 1], 380, true, null, 'cm');
  const nodes = new Map();
  const $ = id => {
    if (!nodes.has(id)) nodes.set(id, sprite());
    return nodes.get(id);
  };
  const noop = () => {};
  Object.assign(ctx, {
    animations, actors, actorRest, $, scene: 'coffee', hall: 'family', coffeeWalk: null,
    myAnimal: 'usagi', navigator: {}, HUG_MS: 3600, hugSound: noop, myCoffeeLife: noop,
    sound: { setScene: noop }, gifs: {}, echoStop: noop, syncSensors: noop, syncTurnControl: noop, note: noop,
    pl: sprite(), travel: null, setWorldState: noop, renderRoom: noop,
    document: { body: sprite(), getElementById: $, querySelectorAll: () => [] },
  });
  vm.runInContext(read('scenes.js'), ctx);
  vm.runInContext(section('  function go(name)', '  // ===== コンパス') +
    section('  let hugEndTimer', '  // ===== 鳴き声を届ける'), ctx);
  actors.forEach(actorRest);
  ctx.showHug('yamane', 'coffee');
  assert.deepEqual([...intervals].map(t => t.ms), [40]);
  const end = [...delays].find(t => t.ms === 3600);
  delays.delete(end);
  end.fn();
  assert.equal(ctx.scene, 'coffee');
  assert.deepEqual([...intervals].map(t => t.ms), [380, 380]);
  ctx.showHug('yamane', 'coffee');
  ctx.go('select');
  assert.equal(intervals.size, 0);
  assert.equal(delays.size, 0);
});
