// node --test tests/scenes.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');
function section(start, end) {
  const i = html.indexOf(start), j = html.indexOf(end, i);
  assert.ok(i >= 0 && j > i, start);
  return html.slice(i, j);
}

function setup() {
  const timers = new Set(), nodes = new Map(), calls = [];
  function $(id) {
    if (!nodes.has(id)) {
      const classes = new Set();
      nodes.set(id, {
        id, style: {}, classes, getAnimations: () => [],
        classList: {
          toggle: (key, on) => on ? classes.add(key) : classes.delete(key),
          add: (...names) => names.forEach(key => classes.add(key)),
          remove: (...names) => names.forEach(key => classes.delete(key)),
        }
      });
    }
    return nodes.get(id);
  }
  const elements = ['room', 'select', 'coffee', 'find', 'hug'].map(name => $('scene-' + name));
  const noop = () => {};
  const ctx = vm.createContext({
    window: {}, $, pl: $('partnerLight'), scene: 'room', hall: 'coffee', gifs: {},
    document: { body: { dataset: {} }, querySelectorAll: sel => sel === '.scene' ? elements : [] },
    sound: { setScene: name => calls.push('sound-' + name) },
    stopRoomAnimation: () => calls.push('stop-room'), wander: () => calls.push('wander'),
    echoStop: () => calls.push('stop-echo'), syncSensors: () => calls.push('sensors-' + ctx.scene),
    syncTurnControl: noop, renderRoom: noop, renderCounter: noop, setWorldState: noop, note: noop,
    idleFront: noop, showFace: noop, MV: { sad: 1 }, sadOnReturn: false, travel: null, leaving: false, lastTouch: 0,
    setTimeout(fn, ms) { const timer = { fn, ms }; timers.add(timer); return timer; },
    clearTimeout(timer) { timers.delete(timer); },
  });
  vm.runInContext(read('scenes.js'), ctx);
  vm.runInContext(section('  function go(name)', '  // ===== コンパス'), ctx);
  return { ctx, $, elements, timers, calls };
}

test('自室・談話室・屋外の往復で表示と操作を一画面に絞り、停止・再開を重複させない', () => {
  const { ctx, $, elements, calls } = setup();
  for (let i = 0; i < 3; i++) {
    for (const scene of ['coffee', 'room', 'outside', 'find', 'room']) {
      ctx.go(scene);
      assert.equal(ctx.document.body.dataset.scene, scene);
      const view = scene === 'outside' ? 'find' : scene;
      assert.deepEqual(elements.filter(el => !el.inert && el.classes.has('active')), [$('scene-' + view)]);
      assert.equal(elements.filter(el => !el.inert).length, 1);
      assert.equal(elements.filter(el => el.classes.has('active')).length, 1);
    }
  }
  assert.equal(calls.filter(c => c === 'stop-room').length, 6);
  assert.equal(calls.filter(c => c === 'wander').length, 6);
  assert.equal(calls.filter(c => c === 'stop-echo').length, 3);
  assert.equal(calls.filter(c => c.startsWith('sensors-')).length, 15);
  assert.equal(calls.filter(c => c.startsWith('sound-')).length, 15);
});

test('丘を共有する場面では音のパネルを維持し、別画面では閉じる', () => {
  const { ctx, $ } = setup();
  ctx.go('outside');
  const panel = $('bgmPanel').classes;
  panel.delete('hidden');
  for (const scene of ['find', 'travel', 'tutor']) {
    ctx.go(scene);
    assert.equal(panel.has('hidden'), false);
    assert.equal($('scene-find').inert, false);
  }
  ctx.go('room');
  assert.equal(panel.has('hidden'), true);
});

test('練習を中断して再開しても、前の流れ星は新しい練習を進めない', () => {
  const { ctx, timers } = setup();
  let falls = 0;
  Object.assign(ctx, { tutSay() {}, skFrame() {}, tutFall() { falls++; }, gotEvent: false });
  vm.runInContext(section('  function startTutor(', '  const seekSay'), ctx);
  ctx.startTutor();
  const oldFall = [...timers].find(t => t.ms === 2200);
  ctx.go('room');
  assert.equal(timers.size, 0);
  ctx.startTutor();
  oldFall.fn();
  assert.equal(falls, 0);
  const current = [...timers].find(t => t.ms === 2200);
  current.fn();
  assert.equal(falls, 1);
});

test('離脱前に予約したこだまは、次の外出で取得されない', () => {
  const { ctx, timers } = setup();
  Object.assign(ctx, {
    echoTok: 1, ECHO_WAIT_MS: 20000, invitedRoom: null, isHost: false, tut: null,
    echoFetch() { throw Error('前のこだまを取得'); }
  });
  vm.runInContext(section('  function echoArm()', '  async function echoFetch('), ctx);
  ctx.go('outside');
  ctx.echoArm();
  const [old] = timers;
  ctx.go('room');
  ctx.go('outside');
  ctx.echoArm();
  assert.equal(timers.size, 1);
  old.fn();
});

test('相手が去った直後に自分で戻ると、退場の予約で移動先から追い出されない', () => {
  const { ctx, timers } = setup();
  Object.assign(ctx, { leaveRoom() {}, backToRoom() { ctx.go('room'); } });
  vm.runInContext(section('  function partnerLeft()', '  function backToRoom()'), ctx);
  ctx.go('find');
  ctx.partnerLeft();
  const [old] = timers;
  ctx.backToRoom();
  assert.equal(ctx.leaving, false);
  ctx.go('coffee');
  old.fn();
  assert.equal(ctx.scene, 'coffee');
});

for (const [file, part] of [['scenes.js', '画面の切り替え'], ['realtime.js', '通信'], ['travel/album.js', 'スタンプ帳の表示']]) {
  test(file + ' の読み込み失敗時に再読み込みを案内する', () => {
    const app = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([, js]) => js.includes('window.AntipodeGeo'));
    assert.ok(html.slice(0, app.index).includes('src="' + file + '?v='));
    const button = {}, start = { querySelector: () => button };
    const window = { AntipodeGeo: {}, createAntipodeAudio() {}, createAnimalAnimations() {}, AntipodeCalendar: {}, createAntipodeSensors() {} };
    if (file !== 'scenes.js') window.createAntipodeScenes = () => {};
    if (file !== 'travel/album.js') window.createStampAlbum = () => {};
    let reloads = 0;
    vm.runInNewContext(app[1], {
      window, document: { getElementById: () => start }, getComputedStyle: () => ({ display: 'none' }),
      location: { reload() { reloads++; } }
    });
    assert.ok(start.innerHTML.includes(part + 'に必要なファイル'));
    button.onclick();
    assert.equal(reloads, 1);
  });
}
