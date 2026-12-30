// node --test tests/realtime.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { setImmediate: tick } = require('node:timers/promises');
const read = file => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', file), 'utf8');
const html = read('index.html');

function deferred() {
  let resolve, reject;
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
}

function setup() {
  const window = {}, channels = [], removed = [], login = deferred(), removal = deferred();
  const sb = {
    auth: { getSession: async () => ({ data: { session: {} } }) },
    realtime: { setAuth: async () => {} },
    channel(name, options) {
      assert.equal(options.config.private, true);
      const ch = {
        calls: [],
        subscribe(fn) { this.status = fn; },
        on(type, filter, fn) { this.receive = fn; },
        async track() { this.calls.push('track'); },
        async untrack() { this.calls.push('untrack'); },
        async send(message) { this.calls.push(message.event); },
      };
      channels.push(ch);
      return ch;
    },
    removeChannel(ch) { removed.push(ch); return removal.promise; },
  };
  vm.runInNewContext(read('realtime.js'), { window, setTimeout });
  const { openChannel } = window.createAntipodeRealtime(sb, () => login.promise);
  return { openChannel, channels, removed, login, removal };
}

test('認証待ちで退出したら、あとでログインしても購読も席の確保もしない', async () => {
  const { openChannel, channels, login } = setup();
  const ch = openChannel('room');
  let claims = 0;
  const waiting = ch.subscribe(() => {}, () => ++claims);
  ch.close();
  login.resolve();
  await waiting;
  assert.equal(claims, 0);
  assert.equal(channels.length, 0);
});

test('席の確保中に退出したら、その席の応答で参加しない', async () => {
  const { openChannel, channels, login } = setup();
  login.resolve();
  const ch = openChannel('room'), seat = deferred();
  let active;
  const waiting = ch.subscribe(() => {}, current => { active = current; return seat.promise; });
  await tick();
  assert.equal(active(), true);
  ch.close();
  assert.equal(active(), false);
  seat.resolve(true);
  await waiting;
  assert.equal(channels.length, 0);
});

test('同じ部屋の解除を待ち、前回の受信・購読完了・送信・二重解除を無視する', async () => {
  const { openChannel, channels, removed, login, removal } = setup();
  login.resolve();
  const old = openChannel('room', { private: false }), seen = [];
  old.on('broadcast', {}, event => seen.push(event));
  await old.subscribe(st => seen.push(st));
  const first = channels[0];
  first.status('SUBSCRIBED');
  first.receive('first');
  old.track({});
  const next = openChannel('room');
  const waiting = next.subscribe(() => {});
  await tick();
  assert.equal(channels.length, 1);
  first.status('SUBSCRIBED');
  first.receive('late');
  old.send({ event: 'late' });
  old.track({});
  old.close();
  assert.deepEqual(seen, ['SUBSCRIBED', 'first']);
  assert.deepEqual(first.calls, ['track', 'untrack']);
  assert.deepEqual(removed, [first]);
  removal.resolve();
  await waiting;
  await next.subscribe(() => {});
  assert.equal(channels.length, 2);
});

test('再購読が完了するまでは在室・操作の送信を止める', async () => {
  const { openChannel, channels, login } = setup();
  login.resolve();
  const ch = openChannel('coffee');
  await ch.subscribe(() => {});
  for (const st of ['SUBSCRIBED', 'CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED', 'SUBSCRIBED']) {
    channels[0].status(st);
    ch.send({ event: 'chirp' });
    ch.track({});
  }
  assert.deepEqual(channels[0].calls, ['chirp', 'track', 'chirp', 'track']);
});

test('退出予告の購読で失敗・時間切れ・遅延成功が混在し、退出が失敗しても全購読を片付ける', async () => {
  const { openChannel, channels, removed, login } = setup();
  const timers = new Set();
  const ctx = { openChannel, setTimeout(fn) { timers.add(fn); return fn; }, clearTimeout(fn) { timers.delete(fn); } };
  vm.runInNewContext(html.match(/^  async function famWithNotice[\s\S]*?^  \}/m)[0], ctx);
  login.resolve();
  const action = ctx.famWithNotice([{ key: 'a' }, { key: 'b' }, { key: 'c' }], async () => { throw Error('offline'); });
  await tick();
  channels[0].status('SUBSCRIBED');
  channels[1].status('CHANNEL_ERROR');
  for (const timeout of timers) timeout();
  channels[2].status('SUBSCRIBED');
  await assert.rejects(action, /offline/);
  assert.deepEqual(channels.map(ch => ch.calls), [['moved', 'moved'], [], []]);
  assert.equal(new Set(removed).size, 3);
  assert.equal(removed.length, 3);
});

function family() {
  let now = 1000000;
  const reads = [], sent = [], timers = new Map();
  const ctx = {
    Date: { now: () => now }, AbortController, navigator: {}, note() {}, setInterval() {},
    setTimeout(fn, ms) { timers.set(fn, ms); return fn; }, clearTimeout(fn) { timers.delete(fn); },
    hall: 'family', scene: 'coffee', famRoom: { id: 'A', key: 'old' }, actors: new Map(),
    coffeePayload: () => ({}), famLoad(signal) {
      const r = deferred();
      reads.push(r);
      signal.addEventListener('abort', () => r.reject(Error('timeout')));
      return r.promise;
    },
    joinCoffee() {
      const key = ctx.famRoom.key;
      ctx.coffeeCh = {
        joined: true, close() {}, untrack() {},
        track() { sent.push(key + ' track'); },
        send({ event }) { sent.push(key + ' ' + event); },
      };
    },
  };
  const start = html.indexOf('  const FAM_LEASE_MS');
  const end = html.indexOf("  document.addEventListener('visibilitychange'", start);
  const code = html.slice(start, end) + '\n' + html.match(/^  function coffeeTrack.*$/m)[0] + '\n' +
    html.slice(html.indexOf('  function coffeeSend'), html.indexOf('  function leaveCoffee'));
  vm.runInNewContext(code, ctx);
  ctx.joinCoffee();
  return {
    ctx, reads, sent,
    answer(key, index = reads.length - 1) { reads[index].resolve([{ id: 'A', key }]); },
    operate() { ctx.coffeeSend('chirp', {}); ctx.coffeeTrack(); },
    advance(ms) { now += ms; },
    fire(ms) {
      const timer = [...timers.keys()].find(fn => timers.get(fn) === ms);
      assert.ok(timer, 'timer ' + ms);
      timers.delete(timer);
      timer();
    },
  };
}

test('#40 通知前の応答を遅らせても旧接続に送らず、変更後の購読と確認を待つ', async () => {
  const { ctx, sent, answer, operate, fire } = family();
  ctx.famWake();
  ctx.famMovedSignal();
  answer('old');
  await tick();
  operate();
  fire(1500);
  answer('new');
  await tick();
  assert.equal(ctx.famRoom.key, 'new');
  ctx.famWake();
  operate();
  assert.deepEqual(sent, []);
  answer('new');
  await tick();
  operate();
  assert.deepEqual(sent, ['new track', 'new chirp', 'new track']);
});

test('通知後も退出処理中は送信停止。鍵が変わらない場合も、待機後の新しい応答で復帰', async () => {
  const { ctx, sent, answer, operate, advance, fire } = family();
  ctx.famMovedSignal();
  fire(1500);
  advance(16000);
  answer('old');
  await tick();
  operate();
  assert.deepEqual(sent, []);
  fire(0);
  answer('old');
  await tick();
  assert.deepEqual(sent, ['old track']);
});

test('復帰前の照会で今の照会を上書きしない。時間切れと有効期限切れでも送信しない', async () => {
  const { ctx, sent, answer, operate, advance, fire, reads } = family();
  ctx.famWake();
  ctx.famWake();
  answer('stale', 0);
  await tick();
  assert.equal(ctx.famRoom.key, 'old');
  fire(15000);
  await tick();
  operate();
  assert.deepEqual(sent, []);
  fire(30000);
  assert.equal(reads.length, 3);
  answer('old');
  await tick();
  advance(180000);
  operate();
  assert.deepEqual(sent, ['old track']);
});
