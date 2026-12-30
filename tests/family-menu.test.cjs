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
    loadRooms: () => rpc('my_families'),
    setRooms: rooms => events.push(['rooms', rooms]),
    showList: () => events.push('list'),
    loadFailed: () => events.push('load error'),
    saved: () => events.push('back'),
    saveFailed: () => events.push('save error'),
  });
  return { menu, calls, events, rpc };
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

function change(a, name) {
  return a.menu.run({
    request: () => a.rpc(name),
    refresh: name !== 'reset_family_code',
    success: result => a.events.push(['success', result]),
    failure: reason => a.events.push(['error', reason]),
    refreshFailed: () => a.events.push('refresh error'),
  });
}

for (const name of ['create_family', 'leave_family', 'reset_family_code']) {
  test(name + ' の成功・失敗で開き直した画面を変えない', async () => {
    for (const fail of [false, true]) {
      const a = setup();
      const old = change(a, name);
      a.menu.leaveView();
      const current = a.menu.open();
      a.calls[1].resolve(rooms);
      await current;
      if (fail) a.calls[0].reject(new Error('offline'));
      else a.calls[0].resolve(true);
      await nextTurn();
      assert.equal(a.calls.length, 2);
      await old;
      assert.deepEqual(a.events, [['rooms', rooms], 'list']);
    }
  });
}

test('作成後の一覧取得中に戻ったら、古い一覧・取得時刻・エラーを反映しない', async () => {
  for (const fail of [false, true]) {
    const a = setup();
    const pending = change(a, 'create_family');
    a.calls[0].resolve({ ok: true, id: 'B' });
    await nextTurn();
    assert.equal(a.calls[1].name, 'my_families');
    a.menu.leaveView();
    if (fail) a.calls[1].reject(new Error('offline'));
    else a.calls[1].resolve(rooms);
    await pending;
    assert.deepEqual(a.events, []);
  }
});

test('作成できたら新しい一覧を先に反映し、作成した部屋を表示する', async () => {
  const a = setup();
  const pending = change(a, 'create_family');
  const result = { ok: true, id: 'B' };
  a.calls[0].resolve(result);
  await nextTurn();
  a.calls[1].resolve(rooms);
  await pending;
  assert.deepEqual(a.events, [['rooms', rooms], ['success', result]]);
});

test('作成上限と、退出成功後の再取得失敗を区別する', async () => {
  const a = setup();
  const create = change(a, 'create_family');
  a.calls[0].resolve({ ok: false, reason: 'too_many' });
  await create;
  assert.deepEqual(a.events, [['error', 'too_many']]);
  const leave = change(a, 'leave_family');
  a.calls[1].resolve(true);
  await nextTurn();
  a.calls[2].reject(new Error('offline'));
  await leave;
  assert.deepEqual(a.events, [['error', 'too_many'], 'refresh error']);
});

// 再発行中に戻っても、同じ一覧から開くQR・コピー・共有には新しい招待を使う。
function inviteScreen() {
  const a = setup();
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const source = html.match(/^  function famViewInvite\(v, r\) \{[\s\S]*?^  \}/m)[0];
  const room = { id: 'A', code: 'old' };
  const buttons = {};
  const links = {};
  const view = {
    set innerHTML(value) {
      for (const key of ['reset', 'copy', 'share']) {
        if (value.includes('data-a="' + key + '"')) buttons[key] = {};
        else delete buttons[key];
      }
    },
    querySelector: selector => buttons[selector.match(/data-a=(\w+)/)?.[1]],
  };
  const context = {
    famRooms: [room], famInviteResets: new Map(), famMenu: a.menu, rpc: a.rpc,
    famUrl: code => 'invite/' + code, tr: text => text, esc: text => text,
    drawQr: (_, url) => { links.qr = url; },
    navigator: { share: ({ url }) => { links.share = url; }, clipboard: { writeText: url => { links.copy = url; } } },
    $: () => ({}), confirm: () => true, toast() {},
    famShow: () => { a.events.push('invite'); open(); },
  };
  const render = vm.runInNewContext(source + '\nfamViewInvite', context);
  function open() { a.menu.leaveView(); return render(view, room); }
  open();
  return { ...a, buttons, links, open };
}

for (const early of [false, true]) {
  test('再発行中に戻り、完了' + (early ? '前' : '後') + 'に招待を開き直しても旧URLを配らない', async () => {
    const a = inviteScreen();
    const reset = a.buttons.reset.onclick();
    assert.equal(a.calls[0].name, 'reset_family_code');
    a.menu.leaveView();
    if (early) {
      a.open();
      assert.equal(a.buttons.copy, undefined);
      assert.equal(a.buttons.share, undefined);
      assert.equal(a.buttons.reset, undefined);
    }
    a.calls[0].resolve('new');
    await reset;
    await nextTurn();
    if (!early) {
      assert.deepEqual(a.events, []);
      a.open();
    }
    await a.buttons.copy.onclick();
    await a.buttons.share.onclick();
    assert.deepEqual(a.links, { qr: 'invite/new', share: 'invite/new', copy: 'invite/new' });
    assert.equal(a.calls.length, 1);
  });
}
