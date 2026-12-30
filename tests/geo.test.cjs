// node --test tests/geo.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const env = { window: {} };
vm.runInNewContext(read('geo.js'), env);
const { rad, deg, bearing, distance, partnerBearing, NEAR_KM } = env.window.AntipodeGeo;
const origin = { lat: 0, lon: 0 };
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test('度とラジアンを符号や回転数を保って変換する', () => {
  close(rad(90), Math.PI / 2);
  close(deg(-Math.PI), -180);
  for (const d of [-360, -8, 0, 12.5, 450]) close(deg(rad(d)), d);
});

test('北から時計回りに東西南北を測り、距離をkm単位で丸めずに返す', () => {
  for (const [lat, lon, angle] of [[1, 0, 0], [0, 1, 90], [-1, 0, 180], [0, -1, 270]]) {
    const point = { lat, lon };
    close(bearing(origin, point), angle);
    close(distance(origin, point), 111.194926644559);
  }
});

test('日付変更線をまたぐときは東西とも短い側の2度分になる', () => {
  const a = { lat: 0, lon: 179 }, b = { lat: 0, lon: -179 };
  close(bearing(a, b), 90);
  close(bearing(b, a), 270);
  close(distance(a, b), 222.389853289117);
  close(distance(b, a), distance(a, b));
});

test('同一点は0km、赤道上の対蹠点は地球半周分', () => {
  const tokyo = { lat: 35.68, lon: 139.69 };
  assert.equal(distance(tokyo, { ...tokyo }), 0);
  close(distance(origin, { lat: 0, lon: 180 }), 6371 * Math.PI);
});

test('2km未満では相手の向きの反対を使い、方角を受信するまでは待つ', () => {
  assert.equal(NEAR_KM, 2);
  const near = { lat: 0, lon: 0.01798 }; // 約1.999km
  assert.ok(distance(origin, near) < 2);
  assert.equal(partnerBearing(origin, near), null);
  assert.equal(partnerBearing(origin, { ...near, h: null }), null);
  assert.equal(partnerBearing(origin, { ...near, h: 0 }), 180);
  assert.equal(partnerBearing(origin, { ...near, h: 350 }), 170);
});

test('2kmを超えると相手の向きにかかわらず位置から方角を求める', () => {
  const far = { lat: 0, lon: 0.018 }; // 約2.002km
  assert.ok(distance(origin, far) > 2);
  close(partnerBearing(origin, far), 90);
  close(partnerBearing(origin, { ...far, h: 0 }), 90);
});

test('旅先の詳細は距離を整数kmに丸め、方角を16方位で表示する', () => {
  const html = read('index.html');
  const fields = {};
  const context = {
    ...env.window.AntipodeGeo,
    me: () => ({ lat: 35.68, lon: 139.69 }),
    travel: { lat: 40.71, lon: -74.01, n: 'ニューヨーク', c: 'アメリカ', cc: 'US' },
    LOCALE: 'ja-JP', tr: (s, value) => s.replace('{0}', value),
    flag: () => '', localTime: () => '', $: id => fields[id] ??= {},
  };
  const directions = html.match(/^  const DIR16 = .*$/m)[0] + '\n' + html.match(/^  const dirName = .*$/m)[0];
  const render = html.match(/^  function renderTravelInfo\(\) \{[\s\S]*?^  \}/m)[0];
  vm.runInNewContext(directions + '\n' + render + '\nrenderTravelInfo();', context);
  assert.equal(fields.tiDist.textContent, '約10,850km');
  assert.equal(fields.tiDir.textContent, '北北東');
});

test('計算ファイルはアプリより先に読み込み、取得できなければ再読み込みを案内する', () => {
  const html = read('index.html');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
  const geo = scripts.findIndex(([, attrs]) => /src=["']geo\.js(?:\?|["'])/.test(attrs));
  const app = scripts.findIndex(([, , body]) => body.includes('window.AntipodeGeo'));
  assert.ok(geo >= 0 && geo < app);
  assert.doesNotMatch(scripts[geo][1], /\b(?:defer|async)\b/);

  const button = {};
  const start = { querySelector: selector => selector === 'button' && button };
  let reloads = 0;
  vm.runInNewContext(scripts[app][2], {
    window: {}, document: { getElementById: id => id === 'startBtns' && start },
    getComputedStyle: () => ({ display: 'none' }),
    location: { reload: () => reloads++ },
  });
  assert.match(start.innerHTML, /もう一度読み込む/);
  assert.equal(reloads, 0);
  button.onclick();
  assert.equal(reloads, 1);
});
