const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const script = new vm.Script(read('audio.js'), { filename: 'audio.js' });
const flush = () => new Promise(resolve => setImmediate(resolve));
function deferred() {
  let resolve, reject;
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
}

// 曲のデータは使わず、取得・再生・停止の完了順と音量を観測する。
function setup({ prefs = {}, fetchTrack, play, unsupported = false } = {}) {
  const media = [], requests = [], oscillators = [], timers = new Set();
  const document = new EventTarget();
  const emit = name => document.dispatchEvent(new Event(name));
  const param = () => ({
    value: 0,
    cancelScheduledValues() {},
    setValueAtTime(v) { this.value = v; },
    linearRampToValueAtTime(v) { this.value = v; },
    exponentialRampToValueAtTime(v) { this.value = v; },
    setTargetAtTime(v) { this.value = v; },
  });
  const node = () => ({
    connect(other) { return other; }, disconnect() {}, start() {}, stop() {},
    frequency: param(), gain: param(), pan: param(), Q: param(),
  });
  let contexts = 0;
  class Context {
    constructor() { contexts++; }
    state = 'running';
    currentTime = 0;
    sampleRate = 100;
    destination = node();
    createBuffer() { return { getChannelData: () => new Float32Array(300) }; }
    createGain = node;
    createBufferSource = node;
    createConvolver = node;
    createStereoPanner = node;
    createBiquadFilter = node;
    createMediaElementSource(el) { return { connect(n) { el.level = n.gain; return n; } }; }
    createOscillator() { const o = node(); oscillators.push(o); return o; }
  }
  class Audio {
    paused = true;
    plays = 0;
    constructor() { media.push(this); }
    setAttribute() {}
    play() { this.plays++; this.paused = false; return play?.(this); }
    pause() { this.paused = true; }
  }
  const window = { AudioContext: unsupported ? undefined : Context };
  script.runInNewContext({
    window, document, Audio, Blob, TextEncoder, URL: { createObjectURL: () => 'blob:test' },
    localStorage: { getItem: k => prefs[k] ?? null, setItem: (k, v) => { prefs[k] = String(v); } },
    setTimeout(fn) { timers.add(fn); return fn; }, clearTimeout(fn) { timers.delete(fn); },
    async fetch(file) {
      requests.push(file);
      await fetchTrack?.(file);
      return { ok: true, arrayBuffer: () => new ArrayBuffer(0) };
    },
  });
  const sound = window.createAntipodeAudio({ hash: () => 0.5, myWho: () => 'me' });
  return {
    sound, media, requests, oscillators, emit, contexts: () => contexts,
    hide(hidden) { document.hidden = hidden; emit('visibilitychange'); },
    finishFades() { for (const fn of [...timers]) { timers.delete(fn); fn(); } },
  };
}

test('直行時も最初の操作まで再生せず、音声の初期化を繰り返さない', async () => {
  const { sound, media, contexts } = setup();
  await sound.setScene('coffee', 'family');
  assert.equal(media.length, 0);
  await sound.start();
  await sound.start();
  assert.equal(contexts(), 1);
  assert.equal(media[0].plays, 1);
  assert.equal(media[0].level.value, 0.075);
});

test('4種類の曲を使い分け、屋外・練習・ハグの切り替えで同じ曲を再開しない', async () => {
  const { sound, media, requests, finishFades } = setup();
  sound.start();
  await sound.setScene('room');
  await sound.setScene('coffee', 'coffee');
  await sound.setScene('coffee', 'family');
  for (const scene of ['outside', 'find', 'hug', 'tutor']) await sound.setScene(scene);
  finishFades();
  assert.deepEqual(requests, ['room_bgm.bin', 'lounge.bin', 'family_bgm.bin', 'outside_bgm.bin']);
  assert.deepEqual(media.map(m => m.paused), [true, true, true, false]);
  assert.equal(media[3].plays, 1);
  assert.equal(media[3].level.value, 0.043);
  await sound.setScene('travel');
  finishFades();
  assert.ok(media.every(m => m.paused));
});

test('読み込み中の自室→屋外→自室で取得は共有し、最後の要求だけが再生する', async () => {
  const load = deferred();
  const { sound, media, requests } = setup({ fetchTrack: () => load.promise });
  sound.start();
  const pending = ['room', 'outside', 'room'].map(scene => sound.setScene(scene));
  load.resolve();
  await Promise.all(pending);
  assert.equal(requests.filter(x => x === 'room_bgm.bin').length, 1);
  assert.equal(media.reduce((sum, m) => sum + m.plays, 0), 1);
  assert.equal(media.find(m => !m.paused).level.value, 0.24);
});

test('切り替え前の play が遅れて成功しても、古い曲の音量を戻さない', async () => {
  const first = deferred();
  const { sound, media } = setup({ play: el => el === media[0] ? first.promise : undefined });
  sound.start();
  const pending = sound.setScene('room');
  await flush();
  await sound.setScene('coffee', 'family');
  first.resolve();
  await pending;
  assert.equal(media[0].level.value, 0);
  assert.ok(media[0].paused);
  assert.equal(media[1].level.value, 0.075);
});

test('古い play の失敗で復帰後の同じ曲を解除しない', async () => {
  const first = deferred();
  const { sound, media, hide } = setup({ play: el => el.plays === 1 ? first.promise : undefined });
  sound.start();
  const pending = sound.setScene('room');
  await flush();
  hide(true); hide(false);
  await flush();
  first.reject(Error('interrupted'));
  await pending;
  await sound.setScene('room');
  assert.equal(media[0].plays, 2);
  assert.equal(media[0].paused, false);
});

test('フェード中に元の部屋に戻っても予約された停止が再生を止めない', async () => {
  const { sound, media, finishFades } = setup();
  sound.start();
  for (const scene of ['room', 'coffee', 'room']) await sound.setScene(scene);
  finishFades();
  assert.equal(media[0].plays, 1);
  assert.equal(media[0].paused, false);
  assert.equal(media[1].paused, true);
});

test('ハグ中に非表示になると全曲を止め、復帰時は最後の曲を設定音量で一度だけ再開', async () => {
  const { sound, media, hide } = setup();
  sound.start();
  await sound.setScene('room');
  await sound.setScene('outside');
  sound.setLevel(30);
  await sound.setScene('hug');
  hide(true);
  assert.ok(media.every(m => m.paused));
  hide(false); hide(false);
  await flush();
  assert.equal(media[1].plays, 2);
  assert.equal(media[1].level.value, 0.043 / 2);
  assert.ok(media[0].paused);
});

test('消音・音量を保存し、画面復帰と再起動の後も勝手に音を出さない', async () => {
  const prefs = {};
  const a = setup({ prefs });
  a.sound.start();
  await a.sound.setScene('room');
  a.sound.setLevel(35);
  await a.sound.toggle();
  a.hide(true); a.hide(false);
  await flush();
  assert.ok(a.media[0].paused);
  const { sound, media, hide } = setup({ prefs });
  sound.start();
  await sound.setScene('outside');
  assert.equal(sound.enabled, false);
  assert.equal(sound.level, 35);
  assert.equal(media.length, 0);
  await sound.setLevel(30);
  assert.equal(sound.enabled, true);
  assert.equal(media[0].level.value, 0.043 / 2);
  await sound.setLevel(0);
  hide(true); hide(false);
  await flush();
  assert.equal(sound.level, 0);
  assert.ok(media[0].paused);
  assert.equal(prefs['antipode-bgm-vol'], '0');
  await sound.toggle(); await sound.toggle();
  assert.equal(sound.level, 60);
});

test('読み込み中に消音した場合は完了後も再生しない', async () => {
  const load = deferred();
  const { sound, media } = setup({ fetchTrack: () => load.promise });
  sound.start();
  const pending = sound.setScene('outside');
  await sound.toggle();
  load.resolve();
  await pending;
  assert.equal(media[0].plays, 0);
});

test('取得失敗・再生拒否から次の操作で復旧し、曲の取得を増やさない', async () => {
  let fail = true;
  const { sound, media, emit, requests } = setup({
    fetchTrack() { if (fail) { fail = false; throw Error('offline'); } },
    play(el) { if (el.plays === 1) throw Error('NotAllowedError'); },
  });
  sound.start();
  await sound.setScene('room');
  for (const event of ['touchend', 'click', 'click']) { emit(event); await flush(); }
  assert.equal(requests.length, 2);
  assert.equal(media.length, 1);
  assert.equal(media[0].plays, 2);
  assert.equal(media[0].level.value, 0.24);
});

test('BGMがOFFでも向き合い・ハグ・星の子・7種類の動物・こだまを鳴らせる', () => {
  const { sound, oscillators, finishFades } = setup({ prefs: { 'antipode-bgm': 'off' } });
  sound.start();
  sound.chime();
  assert.equal(oscillators.length, 2);
  sound.hugSound();
  assert.equal(oscillators.length, 5);
  sound.starTick(); sound.storyChime(); sound.twinkle(20, 0.5); sound.starVoice(-45);
  for (const kind of ['tanuki', 'shimaenaga', 'momonga', 'yamane', 'usagi', 'yanbaru', 'iriomote']) {
    const before = oscillators.length;
    assert.ok(sound.hasVoice(kind));
    sound.animalVoice(kind);
    assert.ok(oscillators.length > before, kind);
  }
  assert.equal(sound.hasVoice('constructor'), false);
  sound.echoVoice('tanuki', 0.5, -1, 'echo');
  sound.echoFade(); finishFades();
});

test('Web Audioが使えない場合も画面の切り替えや音の呼び出しを妨げない', async () => {
  const { sound, media } = setup({ unsupported: true });
  sound.start();
  await sound.setScene('room');
  sound.chime(); sound.animalVoice('tanuki'); sound.echoFade();
  assert.equal(media.length, 0);
});

test('audio.js が取得できない場合は再読み込みを案内する', () => {
  const html = read('index.html');
  const app = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([, js]) => js.includes('window.AntipodeGeo'));
  assert.ok(html.slice(0, app.index).includes('<script src="audio.js?'));
  const button = {}, panel = { querySelector: () => button };
  let reloads = 0;
  vm.runInNewContext(app[1], {
    window: { AntipodeGeo: {} }, document: { getElementById: () => panel },
    getComputedStyle: () => ({ display: 'none' }), location: { reload() { reloads++; } },
  });
  assert.match(panel.innerHTML, /音の再生/);
  button.onclick();
  assert.equal(reloads, 1);
});

test('無音の画面へ移るときはフェードし、途中で非表示になればすぐ停止する', async () => {
  const { sound, media, hide } = setup();
  sound.start();
  await sound.setScene('room');
  await sound.setScene('select');
  assert.equal(media[0].level.value, 0);
  assert.equal(media[0].paused, false);
  hide(true);
  assert.ok(media[0].paused);
  hide(false);
  await flush();
  assert.equal(media[0].plays, 1);
});

test('読み込み中に非表示になり、音量を変えて復帰したら最新の設定を一度だけ適用する', async () => {
  const load = deferred();
  const { sound, media, hide } = setup({ fetchTrack: () => load.promise });
  sound.start();
  const pending = sound.setScene('room');
  hide(true);
  sound.setLevel(25);
  hide(false);
  load.resolve();
  await pending;
  await flush();
  assert.equal(media[0].plays, 1);
  assert.equal(media[0].level.value, 0.24 * (25 / 60));
});
