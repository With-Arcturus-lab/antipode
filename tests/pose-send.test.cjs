// node --test tests/pose-send.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');
const geo = { window: {} };
vm.runInNewContext(read('geo.js'), geo);
const source = [
  ...html.match(/^  const (?:SEND_MS|POSE_\w+) = .*$/gm),
  html.match(/^  function sharedLoc\(\) \{[\s\S]*?^  \}/m)[0],
  html.slice(html.indexOf('  let lastPose ='), html.indexOf('  // 表に戻ったら、待たずにすぐ送る')),
].join('\n');

function setup(fine = true, other = { lat: 40, lon: 40 }) {
  const sent = [];
  let now = 0, timer, interval;
  const ctx = {
    ...geo.window.AntipodeGeo, Date: { now: () => now }, document: { hidden: false },
    setInterval(fn, ms) { timer = fn; interval = ms; },
    roomFine: fine, me: () => ({ lat: 0, lon: 0 }), myCountry: () => 'JP', myWho: () => 'me',
    channel: { joined: true, send({ event, payload }) { assert.equal(event, 'pose'); sent.push({ now, ...payload }); } },
    full: false, partner: { id: 'other', ...other }, myKey: 'test', myAnimal: 'tanuki',
    meFacing: false, myWant: false, placeKey: 'here', heading: 0,
  };
  vm.runInNewContext(source, ctx);
  assert.equal(interval, 250);
  function tick(ms, h) { now = ms; ctx.heading = h; timer(); }
  return { ctx, sent, tick };
}

test('遠距離では回転しても毎秒の最新角度と5秒ごとの位置を送り、静止時の頻度は変えない', () => {
  for (const fine of [true, false]) {
    for (const step of [0, 5]) {
      const { sent, tick } = setup(fine);
      for (let i = 0; i < 240; i++) tick(i * 250, i * step % 360);
      assert.equal(sent.length, 60);
      sent.forEach((p, i) => {
        assert.equal(p.now, i * 1000);
        assert.equal(p.h, i * 4 * step % 360);
        assert.equal('lat' in p, i % 5 === 0);
      });
    }
  }
});

test('遠距離でも向き合い・ハグ希望の開始と解除、場所の変更、強制送信は待たない', () => {
  const { ctx, sent, tick } = setup();
  tick(0, 0);
  ctx.meFacing = true; tick(250, 6);
  ctx.myWant = true; tick(500, 6);
  ctx.meFacing = false; ctx.myWant = false; tick(750, 12);
  ctx.placeKey = 'paris'; tick(1000, 12);
  ctx.sendPose(true);
  assert.deepEqual(sent.map(p => p.now), [0, 250, 500, 750, 1000, 1000]);
  assert.equal(sent[1].facing, true);
  assert.equal(sent[2].want, true);
  assert.equal(sent[3].want, false);
  assert.equal(sent[4].place, 'paris');
});

test('近距離では359度をまたいだ3度の変化も送り、距離の変化は毎回判定する', () => {
  const { ctx, sent, tick } = setup(true, { lat: 0, lon: 0.01 });
  tick(0, 359); tick(250, 1); tick(500, 2);
  ctx.partner.lon = 0.02; tick(750, 5);
  ctx.partner.lon = 0.01; tick(1000, 8);
  assert.deepEqual(sent.map(p => p.h), [359, 2, 8]);
});

test('ランダムな出会いで位置の丸めにより相手側だけ近距離になる場合も角度を送る', () => {
  const { ctx, sent, tick } = setup(false, { lat: 70, lon: 0.1 });
  // 相手の端末が見ている自分の位置との差が2kmを下回り得る緯度。
  ctx.me = () => ({ lat: 70, lon: 0 });
  assert.ok(ctx.distance(ctx.me(), ctx.partner) > 2);
  assert.ok(ctx.distance(ctx.me(), { lat: 70, lon: 0.05 }) < 2);
  tick(0, 0); tick(250, 5);
  assert.equal(sent.length, 2);
});

test('位置が不明なら従来どおり。方角の喪失と復帰、共有位置の変化も抑えない', () => {
  const { ctx, sent, tick } = setup();
  tick(0, 0); tick(250, null); tick(500, 30);
  ctx.partner.lat = null; tick(750, 35);
  ctx.partner.lat = 40; ctx.me = () => null; tick(1000, 40); tick(1250, 45);
  ctx.me = () => ({ lat: 1, lon: 0 }); tick(1500, 50);
  assert.deepEqual(sent.map(p => p.h), [0, null, 30, 35, 40, 45, 50]);
  assert.equal(sent.at(-1).lat, 1);
});

test('画面が裏のとき・一人・未接続なら定期送信せず、新しい相手には最初に全項目を送る', () => {
  const { ctx, sent, tick } = setup();
  tick(0, 0); ctx.document.hidden = true; tick(1000, 10);
  ctx.document.hidden = false; ctx.sendPose(true);
  ctx.partner = null; tick(1250, 15);
  ctx.partner = { id: 'next', lat: 40, lon: 0 };
  ctx.channel.joined = false; tick(1500, 20);
  ctx.channel.joined = true; tick(1750, 25);
  assert.deepEqual(sent.map(p => p.now), [0, 1000, 1750]);
  assert.equal(sent[2].animal, 'tanuki');
});
