// node --test tests/coffee-stars.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('  let world = null,');
const end = html.indexOf('  // --- 二人だけの部屋', start);
assert.ok(start >= 0 && end > start);

async function lounge() {
  const stars = [];
  const nodes = {
    coffeeSky: {
      get childElementCount() { return stars.length; },
      get lastElementChild() { return stars.at(-1); },
      appendChild(star) { stars.push(star); },
    },
    roomMug: { classList: { toggle() {}, remove() {} } }, windowSky: {},
  };
  const channel = {
    people: {},
    on(event, filter, fn) { if (event === 'presence' && filter.event === 'sync') this.sync = fn; },
    subscribe(fn) { this.status = fn; fn('SUBSCRIBED'); },
    track() {}, presenceState() { return this.people; },
  };
  const ctx = {
    scene: 'coffee', hall: 'coffee', myKey: 'me', myId: 'account', tag: id => id,
    IMG_W: 540, IMG_H: 960, MAX_STARS: 24, $: id => nodes[id],
    document: { createElement: () => ({ style: {}, remove: () => stars.pop() }) },
    openChannel: () => channel, rtAuth: async () => {}, tlog() {}, scheduleMatch() {},
    starTick() { assert.fail('談話室では自室の星の音を鳴らさない'); },
  };
  vm.runInNewContext(html.slice(start, end) + '\njoinWorld()', ctx);
  await Promise.resolve();
  return {
    stars, status: channel.status,
    sync(people) { channel.people = people; channel.sync(); },
    go(scene, hall) { Object.assign(ctx, { scene, hall }); ctx.renderRoom(); },
  };
}

const waiting = { state: 'waiting' };
test('招待待ち、自分、別端末、出会った人を除き、待つ人が帰ったら消灯する', async () => {
  const room = await lounge();
  room.sync({ me: [waiting], twin: [{ ...waiting, tw: 'account' }], invite: [{ state: 'inviting' }],
    a: [waiting], b: [waiting], c: [{ state: 'facing' }], d: [{ state: 'coffee' }] });
  assert.equal(room.stars.length, 2);
  const first = room.stars[0];
  room.sync({ a: [waiting], b: [waiting, { state: 'matched' }] });
  assert.equal(room.stars.length, 1);
  assert.equal(room.stars[0], first);
  room.sync({ a: [{ state: 'room' }] });
  assert.equal(room.stars.length, 0);
});

test('入室時にも表示し、とっておきの部屋や切断中には表示しない', async () => {
  const room = await lounge();
  room.go('room', 'coffee');
  room.sync({ a: [waiting] });
  assert.equal(room.stars.length, 0);
  room.go('coffee', 'coffee');
  assert.equal(room.stars.length, 1);
  room.go('coffee', 'family');
  room.sync({ a: [waiting] });
  assert.equal(room.stars.length, 0);
  room.go('coffee', 'coffee');
  room.status('CHANNEL_ERROR');
  assert.equal(room.stars.length, 0);
  room.status('SUBSCRIBED');
  room.go('coffee', 'coffee');
  assert.equal(room.stars.length, 0);
  room.sync({ a: [waiting] });
  assert.equal(room.stars.length, 1);
});
