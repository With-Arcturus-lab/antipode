// node --test tests/sensors.test.cjs
// テスト用のイベントと架空の測位結果だけを使う。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function events() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    fire(type, data) { listeners.get(type)?.forEach(fn => fn({ type, ...data })); },
    count(type) { return listeners.get(type)?.size || 0; }
  };
}
function setup({ ask, coarse = true, absolute = false, state = 'prompt', geo } = {}) {
  const window = events(), orientation = Object.assign(events(), { angle: 0 });
  if (absolute) window.ondeviceorientationabsolute = null;
  if (ask) window.DeviceOrientationEvent = { requestPermission: ask };
  const status = { state };
  const requests = [], watches = new Set(), timers = new Set();
  const geolocation = geo === undefined ? {
    watchPosition(ok, fail, options) {
      const id = requests.length;
      requests.push({ ok, fail, options });
      watches.add(id);
      return id;
    },
    clearWatch(id) { assert.ok(watches.delete(id)); }
  } : geo;
  let now = 1800000000000;
  function timer(fn, ms, repeat) {
    const t = { fn, ms, repeat };
    timers.add(t);
    return t;
  }
  const ctx = vm.createContext({
    window, screen: { orientation }, matchMedia: () => ({ matches: coarse }),
    navigator: { geolocation, permissions: { query: () => status } },
    Date: { now: () => now },
    setTimeout: (fn, ms) => timer(fn, ms, false), setInterval: (fn, ms) => timer(fn, ms, true),
    clearTimeout: t => timers.delete(t), clearInterval: t => timers.delete(t)
  });
  for (const file of ['geo.js', 'sensors.js']) vm.runInContext(read(file), ctx);
  const logs = { headings: [], manual: 0, stopped: 0, changed: 0, denied: 0, unavailable: 0 };
  const sensors = window.createAntipodeSensors({
    onTilt() {}, onHeading(value) { logs.headings.push(value); },
    onManual() { logs.manual++; }, onStop() { logs.stopped++; },
    onLocation() { logs.changed++; }, onDenied() { logs.denied++; }, onUnavailable() { logs.unavailable++; }
  });
  return {
    sensors, window, orientation, logs, requests, watches, timers,
    change(state) { status.state = state; status.onchange(); },
    tick(ms) {
      now += ms;
      for (const t of [...timers]) if (t.ms === ms && timers.has(t)) {
        if (!t.repeat) timers.delete(t);
        t.fn();
      }
    },
    position(age = 0) {
      return { timestamp: now - age, coords: { latitude: 0.0123, longitude: -0.0567 } };
    }
  };
}

test('iPhone の許可は操作中に一度。待機中に離れたら監視せず、復帰時だけ開始', async () => {
  let resolve, calls = 0;
  const { sensors, window, orientation, timers } = setup({
    ask() { calls++; return new Promise(done => { resolve = done; }); }
  });
  const first = sensors.askCompass();
  assert.equal(first, sensors.askCompass());
  assert.equal(calls, 1);
  sensors.setActive(true, false);
  sensors.setActive(false, false);
  resolve('granted');
  assert.equal(await first, true);
  assert.equal(window.count('deviceorientation'), 0);
  for (let i = 0; i < 3; i++) {
    sensors.setActive(true, false);
    sensors.setActive(true, false);
    assert.equal(window.count('deviceorientation'), 1);
    assert.equal(orientation.count('change'), 1);
    assert.equal(timers.size, 1);
    sensors.setActive(false, false);
    assert.equal(window.count('deviceorientation') + orientation.count('change') + timers.size, 0);
  }
  assert.equal(calls, 1);
});

test('拒否・例外時はスマホでは停止し、PC は手動操作へ進める', async () => {
  for (const ask of [() => 'denied', () => { throw Error(); }]) {
    for (const coarse of [true, false]) {
      const { sensors, tick, logs } = setup({ ask, coarse });
      sensors.setActive(true, false);
      assert.equal(await sensors.askCompass(), !coarse);
      tick(2500);
      assert.equal(logs.manual, coarse ? 0 : 1);
    }
  }
});

test('北をまたぐ回転を短い方向に平滑化。画面回転は次の測定を待たず反映し、復帰時は前の向きを混ぜない', async () => {
  const { sensors, window, orientation, logs, tick } = setup();
  await sensors.askCompass();
  sensors.setActive(true, false);
  const send = h => window.fire('deviceorientation', { webkitCompassHeading: h });
  send(7); send(9);
  const [a, b] = logs.headings;
  assert.ok(Math.abs(a - 359) < 1e-8 && b > 359 && b < 360);
  orientation.angle = 90;
  orientation.fire('change');
  assert.ok(Math.abs(logs.headings.at(-1) - (b - 270)) < 1e-8);
  sensors.setActive(false, false);
  send(98);
  assert.equal(logs.headings.length, 3);
  sensors.setActive(true, false);
  send(98);
  assert.ok(Math.abs(logs.headings.at(-1) - 180) < 1e-8);
  tick(2500);
  assert.equal(logs.manual, 0);
});

test('相対値・欠損値では手動操作を妨げず、遅れて来た絶対方位を採用する', async () => {
  for (const absolute of [true, false]) {
    const { sensors, window, tick, logs } = setup({ absolute });
    await sensors.askCompass();
    sensors.setActive(true, false);
    const type = absolute ? 'deviceorientationabsolute' : 'deviceorientation';
    window.fire('deviceorientation', { alpha: 20, absolute: false });
    window.fire(type, { alpha: NaN, webkitCompassHeading: -1 });
    tick(2500);
    assert.equal(logs.manual, 1);
    assert.equal(logs.headings.length, 0);
    window.fire(type, { alpha: 262, absolute: !absolute });
    assert.ok(Math.abs(logs.headings[0] - 90) < 1e-8);
  }
});

test('同時の測位は1件。結果を丸めてすぐ監視を解除し、古いキャッシュを採用しない', async () => {
  const { sensors, requests, watches, position, logs, tick } = setup();
  const first = sensors.beginLocation();
  assert.equal(first, sensors.beginLocation());
  sensors.setActive(true, true);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].options.maximumAge, 120000);
  requests[0].ok(position());
  assert.equal(await first, true);
  assert.equal(watches.size, 0);
  assert.ok(sensors.current().lat === 0.01 && sensors.current().lon === -0.06);
  sensors.beginLocation();
  requests[1].ok(position(30000));
  assert.equal(logs.changed, 1);
  sensors.setActive(false, false);
  tick(900000);
  assert.equal(sensors.current(), null);
  assert.equal(logs.changed, 2);
});

test('離脱時は待機を解消し、遅れた成功も拒否も次の外出に持ち込まない', async () => {
  const { sensors, requests, watches, position, logs } = setup();
  const first = sensors.beginLocation();
  sensors.setActive(false, false);
  assert.equal(await first, false);
  assert.equal(watches.size, 0);
  sensors.setActive(true, true);
  sensors.setActive(true, true);
  requests[0].ok(position());
  requests[0].fail({ code: 1 });
  assert.equal(logs.changed + logs.denied, 0);
  assert.equal(watches.size, 1);
  requests[1].ok(position());
  assert.equal(logs.changed, 1);
  assert.equal(watches.size, 0);
});

test('許可の取り消しで位置を消去し、再許可後は表示中だけ再開する', async () => {
  const { sensors, requests, position, change, logs } = setup({ state: 'granted' });
  await Promise.resolve();
  sensors.setActive(true, true);
  requests[0].ok(position());
  const p = sensors.beginLocation();
  change('denied');
  assert.equal(await p, false);
  assert.equal(sensors.current(), null);
  assert.equal(await sensors.beginLocation(), false);
  assert.equal(logs.denied, 1);
  change('granted');
  assert.equal(requests.length, 3);
  requests[2].fail({ code: 1 });
  assert.equal(sensors.blocked, true);
  sensors.setActive(false, false);
  change('granted');
  assert.equal(requests.length, 3);
});

test('一時的な失敗は5秒おきに3回まで再試行し、離脱時は予約も解除する', () => {
  const { sensors, requests, timers, tick, logs } = setup();
  sensors.setActive(true, true);
  for (let i = 0; i < 4; i++) {
    requests[i].fail({ code: 3 });
    tick(5000);
  }
  assert.equal(requests.length, 4);
  assert.equal(logs.unavailable, 1);
  sensors.beginLocation();
  requests[4].fail({ code: 2 });
  sensors.setActive(false, false);
  tick(5000);
  assert.equal(timers.size, 0);
  assert.equal(requests.length, 5);
});

test('測位APIなし・同期例外・単発APIでも待機を残さない', async () => {
  for (const geo of [null, { getCurrentPosition() { throw Error(); } }, { getCurrentPosition(ok, fail) { fail({code: 2}); } }]) {
    const { sensors } = setup({ geo });
    assert.equal(await sensors.beginLocation(), false);
    assert.equal(sensors.pendingLocation, undefined);
  }
});

test('設定を毎回確認に戻した後の復帰では取得せず、次の操作で初めて測位する', async () => {
  const { sensors, change, requests, position, tick } = setup({ state: 'granted' });
  await Promise.resolve();
  sensors.setActive(true, true);
  requests[0].ok(position());
  change('prompt');
  assert.equal(sensors.current(), null);
  sensors.setActive(false, false);
  sensors.setActive(true, true);
  tick(60000);
  assert.equal(requests.length, 1);
  sensors.beginLocation();
  assert.equal(requests.length, 2);
});

test('練習では測位しない。外での更新は一つだけで、相手を見つけたら定期更新を停止する', () => {
  const { sensors, requests, position, tick } = setup();
  sensors.setActive(true, false);
  assert.equal(requests.length, 0);
  sensors.setActive(true, true, true);
  requests[0].ok(position(290000));
  sensors.setActive(true, true, true);
  tick(60000);
  assert.equal(requests.length, 2);
  requests[1].ok(position(290000));
  sensors.setActive(true, true, false);
  tick(60000);
  assert.equal(requests.length, 2);
});

test('sensors.js を取得できなければ案内から再読み込みできる', () => {
  const html = read('index.html');
  const app = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([, js]) => js.includes('window.AntipodeGeo'));
  assert.match(html.slice(0, app.index), /<script src="sensors\.js\?v=\d+"><\/script>/);
  const button = {}, start = { querySelector: () => button };
  let reloads = 0;
  vm.runInNewContext(app[1], {
    window: { AntipodeGeo: {}, createAntipodeAudio() {}, createAnimalAnimations() {}, AntipodeCalendar: {} },
    document: { getElementById: () => start }, getComputedStyle: () => ({ display: 'none' }),
    location: { reload() { reloads++; } }
  });
  assert.match(start.innerHTML, /コンパスと位置情報の取得/);
  button.onclick();
  assert.equal(reloads, 1);
});
