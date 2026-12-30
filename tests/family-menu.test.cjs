// node --test tests/family-menu.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { setImmediate: nextTurn } = require('node:timers/promises');

const menuSource = fs.readFileSync(path.join(__dirname, '../family/menu-requests.js'), 'utf8');

// 通信ごとに応答を保留。タイマーや本番のアカウントを使わず任意の順に返す。
function setup(options = {}) {
  const calls = [], events = [];
  let timer;
  const env = { window: {}, AbortController,
    setTimeout(fn) { timer = fn; return fn; },
    clearTimeout(fn) { if (timer === fn) timer = undefined; },
  };
  vm.runInNewContext(menuSource, env);
  function rpc(name, args, signal) {
    return new Promise((resolve, reject) => calls.push({ name, args, signal, resolve, reject }));
  }
  const menu = env.window.createFamilyMenuRequests({
    rpc,
    loadRooms: signal => rpc('my_families', {}, signal),
    setRooms: rooms => events.push(['rooms', rooms]),
    showList: () => events.push('list'),
    loadFailed: () => events.push('load error'),
    saved: () => events.push('back'),
    saveFailed: () => events.push('save error'),
    ...options,
  });
  return { menu, calls, events, rpc, expire: () => timer(), hasTimer: () => !!timer };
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
  const context = { famRooms: [{ id: 'A', code: 'old' }] };
  const a = setup({
    setRooms: rooms => context.famSetRooms(rooms),
    getRoom: id => context.famRooms.find(room => room.id === id),
  });
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const source = html.match(/^  function famViewInvite\(v, r\) \{[\s\S]*?^  \}/m)[0];
  const setter = html.match(/^  function famSetRooms.*$/m)[0];
  const buttons = {};
  const links = {};
  const view = {
    set innerHTML(value) {
      delete links.qr;
      for (const key of ['reset', 'copy', 'share', 'reload']) {
        if (value.includes('data-a="' + key + '"')) buttons[key] = {};
        else delete buttons[key];
      }
    },
    querySelector: selector => buttons[selector.match(/data-a=(\w+)/)?.[1]],
  };
  Object.assign(context, {
    famMenu: a.menu, openFam: a.menu.open,
    famUrl: code => 'invite/' + code, tr: text => text, esc: text => text,
    drawQr: (_, url) => { links.qr = url; },
    navigator: { share: ({ url }) => { links.share = url; }, clipboard: { writeText: url => { links.copy = url; } } },
    $: () => ({}), confirm: () => true, toast() {},
    famShow: (_, room) => { a.events.push('invite'); open(room.id); },
  });
  const render = vm.runInNewContext([setter, source, 'famViewInvite'].join('\n'), context);
  function open(id = 'A') {
    a.menu.leaveView();
    return render(view, context.famRooms.find(room => room.id === id));
  }
  open();
  return { ...a, buttons, links, open, rooms: () => context.famRooms };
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

async function checkInvite(a, code) {
  await a.buttons.copy.onclick();
  await a.buttons.share.onclick();
  const url = 'invite/' + code;
  assert.deepEqual(a.links, { qr: url, share: url, copy: url });
}

test('#62 再発行後に開き直した一覧の旧応答が届いてもQR・コピー・共有は新URLを使う', async () => {
  const a = inviteScreen();
  const reset = a.buttons.reset.onclick();
  a.menu.leaveView();
  const list = a.menu.open();
  assert.deepEqual(a.calls.map(c => c.name), ['reset_family_code', 'my_families']);
  a.calls[0].resolve('new');
  await reset;
  a.calls[1].resolve([{ id: 'B', code: 'other' }, { id: 'A', code: 'old', key: 'updated' }]);
  await list;
  assert.deepEqual(a.events, ['list']);
  a.open();
  await checkInvite(a, 'new');
  assert.equal(a.rooms()[1].key, 'updated');
  a.open('B');
  await checkInvite(a, 'other');
});

function checkHidden(a) {
  assert.equal(a.links.qr, undefined);
  for (const key of ['copy', 'share', 'reset']) assert.equal(a.buttons[key], undefined);
}

test('一覧が先に届いたら、開き直した招待は再発行の完了を待つ', async () => {
  const a = inviteScreen();
  const reset = a.buttons.reset.onclick();
  const list = a.menu.open();
  a.calls[1].resolve([{ id: 'A', code: 'old' }]);
  await list;
  const invite = a.open();
  checkHidden(a);
  a.calls[0].resolve('new');
  await Promise.all([reset, invite]);
  await checkInvite(a, 'new');
  assert.deepEqual(a.events, ['list', 'invite']);
  assert.equal(a.hasTimer(), false);
});

for (const first of ['再発行', '一覧']) {
  test(first + 'が先に届いても他端末で変更された招待や後続の一覧を上書きしない', async () => {
    const a = inviteScreen();
    const reset = a.buttons.reset.onclick();
    const list = a.menu.open();
    const finish = async () => { a.calls[0].resolve('local'); await reset; };
    if (first === '再発行') await finish();
    a.calls[1].resolve([{ id: 'A', code: 'remote' }]);
    await list;
    const finishing = first === '一覧' ? finish() : null;
    const invite = a.open();
    checkHidden(a);
    await nextTurn();
    assert.equal(a.calls[2].name, 'my_families');
    a.calls[2].resolve([{ id: 'A', code: 'remote' }]);
    await Promise.all([invite, finishing]);
    await checkInvite(a, 'remote');
    const fresh = a.menu.open();
    a.calls[3].resolve([{ id: 'A', code: 'latest' }]);
    await fresh;
    a.open();
    await checkInvite(a, 'latest');
  });
}

for (const failure of ['拒否', '通信エラー', 'タイムアウト']) {
  test('再発行の' + failure + '後は旧URLを隠し、一覧を読み直して復帰する', async () => {
    const a = inviteScreen();
    const reset = a.buttons.reset.onclick();
    const list = a.menu.open();
    if (failure === '拒否') a.calls[0].resolve(null);
    else if (failure === '通信エラー') a.calls[0].reject(new Error('offline'));
    else a.expire();
    await reset;
    assert.equal(a.hasTimer(), false);
    assert.equal(a.calls[0].signal.aborted, failure === 'タイムアウト');
    a.calls[1].resolve([{ id: 'A', code: 'old' }]);
    await list;
    a.open();
    checkHidden(a);
    const retry = a.buttons.reload.onclick();
    assert.equal(a.calls[2].name, 'my_families');
    const code = failure === '拒否' ? 'old' : 'confirmed';
    a.calls[2].resolve([{ id: 'A', code }]);
    await retry;
    a.calls[0].resolve('late');
    await nextTurn();
    a.open();
    await checkInvite(a, code);
  });
}

test('一覧が先に届いた後で再発行がタイムアウトしても戻る操作で旧URLを復活させない', async () => {
  const a = inviteScreen();
  const reset = a.buttons.reset.onclick();
  const list = a.menu.open();
  a.calls[1].resolve([{ id: 'A', code: 'old' }]);
  await list;
  const invite = a.open();
  a.expire();
  await Promise.all([reset, invite]);
  checkHidden(a);
  assert.ok(a.buttons.reload);
  a.open();
  checkHidden(a);
});

test('再発行中に退出済みとなった部屋を復活させず、さらに古い一覧も無視する', async () => {
  const a = inviteScreen();
  const reset = a.buttons.reset.onclick();
  const stale = a.menu.open();
  const latest = a.menu.open();
  a.calls[0].resolve('new');
  await reset;
  a.calls[2].resolve([{ id: 'B', code: 'other' }]);
  await latest;
  a.calls[1].resolve([{ id: 'A', code: 'old' }]);
  await stale;
  assert.deepEqual(a.rooms(), [{ id: 'B', code: 'other' }]);
  assert.deepEqual(a.events, ['list']);
});

test('#62 別端末が先に発行したremoteが一覧で遅れても、再確認したlocalを使う', async () => {
  const a = inviteScreen();
  const reset = a.buttons.reset.onclick();
  a.menu.leaveView();
  const list = a.menu.open();
  const snapshot = [{ id: 'A', code: 'remote' }];
  a.calls[0].resolve('local');
  await reset;
  a.calls[1].resolve(snapshot);
  await list;
  const invite = a.open();
  checkHidden(a);
  assert.deepEqual(a.calls.map(c => c.name), ['reset_family_code', 'my_families', 'my_families']);
  a.calls[2].resolve([{ id: 'A', code: 'local' }]);
  await invite;
  await checkInvite(a, 'local');
});

test('一覧が先に届いても再発行後にだけ再確認し、その間は招待を隠す', async () => {
  const a = inviteScreen();
  const reset = a.buttons.reset.onclick();
  const list = a.menu.open();
  a.calls[1].resolve([{ id: 'A', code: 'remote' }]);
  await list;
  const invite = a.open();
  checkHidden(a);
  assert.equal(a.calls.length, 2);
  a.calls[0].resolve('local');
  await nextTurn();
  checkHidden(a);
  assert.equal(a.calls[2].name, 'my_families');
  a.calls[2].resolve([{ id: 'A', code: 'local' }]);
  await Promise.all([reset, invite]);
  await checkInvite(a, 'local');
});

async function conflictingList() {
  const a = inviteScreen();
  const reset = a.buttons.reset.onclick();
  const list = a.menu.open();
  a.calls[0].resolve('local');
  await reset;
  a.calls[1].resolve([{ id: 'A', code: 'remote' }]);
  await list;
  return a;
}

for (const reason of ['通信失敗', 'タイムアウト', '退出済み']) {
  test('別端末と競合して再確認が' + reason + 'なら、どちらの招待も表示しない', async () => {
    const a = await conflictingList();
    const invite = a.open();
    checkHidden(a);
    if (reason === '通信失敗') a.calls[2].reject(new Error('offline'));
    else if (reason === 'タイムアウト') a.expire();
    else a.calls[2].resolve([]);
    await invite;
    assert.equal(a.hasTimer(), false);
    assert.equal(a.calls[2].signal.aborted, reason === 'タイムアウト');
    a.calls[2].resolve([{ id: 'A', code: 'late' }]);
    await nextTurn();
    a.open();
    checkHidden(a);
    assert.ok(a.buttons.reload);
  });
}

test('別端末との競合を確認中に再入場しても、遅い確認結果で一覧と画面を戻さない', async () => {
  const a = await conflictingList();
  const pending = a.open();
  const fresh = a.menu.open();
  a.calls[3].resolve([{ id: 'A', code: 'latest' }]);
  await fresh;
  a.open();
  await checkInvite(a, 'latest');
  a.calls[2].resolve([{ id: 'A', code: 'stale' }]);
  await pending;
  assert.deepEqual(a.events, ['list', 'list']);
  a.open();
  await checkInvite(a, 'latest');
});

test('並行した一覧が再発行前または再発行後のコードなら追加通信しない', async () => {
  for (const code of ['old', 'local']) {
    const a = inviteScreen();
    const reset = a.buttons.reset.onclick();
    const list = a.menu.open();
    a.calls[0].resolve('local');
    await reset;
    a.calls[1].resolve([{ id: 'A', code }]);
    await list;
    a.open();
    await checkInvite(a, 'local');
    assert.equal(a.calls.length, 2);
  }
});
