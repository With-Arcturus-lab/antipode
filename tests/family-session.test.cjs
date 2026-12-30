// メニュー用JSを読み込まない招待・直行時の処理。ブラウザや実際の接続は使わない。
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { setImmediate: nextTurn } = require('node:timers/promises');
const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

function handler(name) {
  const match = html.match(new RegExp('^  (?:async )?function ' + name + '\\(\\) \\{[\\s\\S]*?^  \\}', 'm'));
  assert.ok(match, name);
  return match[0];
}

function invitation() {
  const calls = [], timers = [];
  const modal = { hidden: true };
  const nodes = { famJoin: { classList: {
    contains: () => modal.hidden,
    remove: () => { modal.hidden = false; },
  } }, famJoinGo: {}, famJoinNick: {}, famJoinErr: {}, famJoinNames: {} };
  const context = {
    scene: 'room', acctReady: true, firstOpen: () => false, pendingFamily: 'test',
    checkingInvite: false, myNick: '', esc: name => name, $: id => nodes[id],
    document: { querySelector: selector => modal.nick && selector.includes('#nickAsk:not(.hidden)') },
    rpc: name => new Promise(resolve => calls.push({ name, resolve })),
    setTimeout: cb => timers.push(cb),
  };
  const ask = vm.runInNewContext(handler('famJoinBusy') + '\n' + handler('famAskJoin') + '\nfamAskJoin', context);
  return { calls, timers, ask, modal, context, nodes };
}

test('#41 招待の応答を待つ間にニックネーム入力を開いたら、閉じるまで表示を待つ', async () => {
  const a = invitation();
  const pending = a.ask();
  assert.equal(a.calls[0].name, 'peek_family');
  a.modal.nick = true;
  a.calls[0].resolve({ ok: true, count: 1, names: ['そら'] });
  await nextTurn();
  assert.equal(a.modal.hidden, true);
  a.modal.nick = false;
  a.context.myNick = 'つき';
  a.timers.shift()();
  await pending;
  assert.equal(a.modal.hidden, false);
  assert.equal(a.nodes.famJoinNick.value, 'つき');
  await a.ask();
  assert.equal(a.calls.length, 1);
});

test('#41 確認待ちの招待が取り消されていたら再表示しない', async () => {
  const a = invitation();
  const pending = a.ask();
  a.context.pendingFamily = null;
  a.calls[0].resolve({ ok: true, count: 1, names: ['そら'] });
  await pending;
  assert.equal(a.modal.hidden, true);
  assert.equal(a.calls.length, 1);
});

for (const fail of [false, true]) {
  test('同じ部屋に再入室した後は前の接続の' + (fail ? '失敗' : '成功') + 'で再確認を妨げない', async () => {
    const reads = [], scheduled = [];
    const ctx = {
      scene: 'coffee', hall: 'family', famRoom: { id: 'A', key: 'current' },
      navigator: {}, AbortController, setTimeout, clearTimeout, famMovingUntil: 0,
      coffeeCh: {}, famChecking: null, famCheckedAt: 0, famLoadedAt: 123, famRooms: [],
      famLoad: () => new Promise((resolve, reject) => reads.push({ resolve, reject })),
      famScheduleCheck: ms => scheduled.push(ms), FAM_CHECK_MS: 120000, FAM_RETRY_MS: 30000,
      famResume() {}, famLeaseOK: () => true,
    };
    const check = vm.runInNewContext(handler('famRecheck') + '\nfamRecheck', ctx);
    const old = check();
    ctx.coffeeCh = {};
    ctx.famChecking = null;
    const current = check();
    if (fail) reads[0].reject(new Error('offline'));
    else reads[0].resolve([]);
    await old;
    assert.equal(check(), current);
    assert.equal(ctx.famCheckedAt, 0);
    assert.deepEqual(scheduled, []);
    reads[1].resolve([{ id: 'A', key: 'current' }]);
    await current;
    assert.ok(ctx.famCheckedAt > 0);
    assert.deepEqual(scheduled, [120000]);
    assert.equal(ctx.famLoadedAt, 123);
    assert.deepEqual(ctx.famRooms, []);
  });
}
