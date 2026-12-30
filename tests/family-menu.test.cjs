// node --test tests/family-menu.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { setImmediate: nextTurn } = require('node:timers/promises');

const env = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../family/menu-requests.js'), 'utf8'), env);

// 通信ごとに応答を保留。タイマーや本番のアカウントを使わず任意の順に返す。
function setup() {
  const calls = [], events = [];
  function rpc(name, args) {
    return new Promise((resolve, reject) => calls.push({ name, args, resolve, reject }));
  }
  const menu = env.window.createFamilyMenuRequests({
    rpc,
    setRooms: rooms => events.push(['rooms', rooms]),
    showList: () => events.push('list'),
    loadFailed: () => events.push('load error'),
    saved: () => events.push('back'),
    saveFailed: () => events.push('save error'),
  });
  return { menu, calls, events };
}

const rooms = [{ id: 'A' }, { id: 'B' }];

for (const fail of [false, true]) {
  test('#55 開き直した後に古い一覧の取得が' + (fail ? '失敗' : '成功') + 'しても表示と一覧を変えない', async () => {
    const { menu, calls, events } = setup();
    const old = menu.open();
    menu.leaveView();
    const current = menu.open();
    assert.deepEqual(calls.map(c => c.name), ['my_families', 'my_families']);
    calls[1].resolve(rooms);
    await current;
    if (fail) calls[0].reject(new Error('offline'));
    else calls[0].resolve([]);
    await old;
    assert.deepEqual(events, [['rooms', rooms], 'list']);
  });
}

test('現在の一覧の取得エラーは表示し、再度開くと取得し直せる', async () => {
  const { menu, calls, events } = setup();
  const first = menu.open();
  calls[0].reject(new Error('offline'));
  await first;
  const retry = menu.open();
  calls[1].resolve([]);
  await retry;
  assert.deepEqual(events, ['load error', ['rooms', []], 'list']);
});

for (const stage of ['保存', '保存後の一覧取得']) {
  for (const fail of [false, true]) {
    test('#56 ' + stage + '中に画面を移動したら、古い' + (fail ? '失敗' : '成功') + 'を反映しない', async () => {
      const { menu, calls, events } = setup();
      const pending = menu.saveNick('A', 'そら');
      if (stage === '保存後の一覧取得') {
        calls[0].resolve();
        await nextTurn();
        assert.equal(calls[1].name, 'my_families');
      }
      const old = calls.at(-1);
      menu.leaveView();
      const reopened = menu.open();
      calls.at(-1).resolve(rooms);
      await reopened;
      if (fail) old.reject(new Error('offline'));
      else old.resolve([]);
      await nextTurn();
      assert.equal(calls.length, stage === '保存' ? 2 : 3);
      await pending;
      assert.deepEqual(events, [['rooms', rooms], 'list']);
    });
  }
}

test('#56 戻る操作だけでも、前の保存で二度目の移動をしない', async () => {
  const { menu, calls, events } = setup();
  const pending = menu.saveNick('A', 'そら');
  menu.leaveView();
  calls[0].resolve();
  await nextTurn();
  assert.equal(calls.length, 1);
  await pending;
  assert.deepEqual(events, []);
});

test('呼び名の保存先は元の部屋。最新の一覧を反映してから一度だけ戻る', async () => {
  const { menu, calls, events } = setup();
  const pending = menu.saveNick('A', 'そら');
  assert.equal(calls[0].name, 'set_family_nick');
  assert.deepEqual({ ...calls[0].args }, { room: 'A', nick: 'そら' });
  calls[0].resolve();
  await nextTurn();
  assert.deepEqual(events, []);
  assert.equal(calls[1].name, 'my_families');
  const updated = [{ id: 'A', members: [{ me: true, nickname: 'そら' }] }, rooms[1]];
  calls[1].resolve(updated);
  await pending;
  assert.deepEqual(events, [['rooms', updated], 'back']);
});

test('現在の保存の失敗は通知し、画面を戻さず再試行できる', async () => {
  const { menu, calls, events } = setup();
  const pending = menu.saveNick('B', 'うみ');
  calls[0].reject(new Error('offline'));
  await pending;
  assert.deepEqual(events, ['save error']);
  const retry = menu.saveNick('B', 'うみ');
  calls[1].resolve();
  await nextTurn();
  calls[2].resolve(rooms);
  await retry;
  assert.deepEqual(events, ['save error', ['rooms', rooms], 'back']);
});

test('一覧を閉じた後の成功は、部屋データも表示も変更しない', async () => {
  const { menu, calls, events } = setup();
  const pending = menu.open();
  menu.leaveView();
  calls[0].resolve(rooms);
  await pending;
  assert.deepEqual(events, []);
});

test('保存後の一覧取得が失敗しても以前の一覧で詳細に戻らない', async () => {
  const { menu, calls, events } = setup();
  const pending = menu.saveNick('A', 'そら');
  calls[0].resolve();
  await nextTurn();
  calls[1].reject(new Error('offline'));
  await pending;
  assert.deepEqual(events, ['save error']);
});
