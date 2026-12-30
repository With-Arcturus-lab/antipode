// 起動に必要なHTML側の処理を実行し、外部スクリプトの通信だけを制御する。
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');
const source = read('family/menu-requests.js');
const handlers = ['loadFamMenu', 'openFam', 'famClose'].map(name => {
  const match = html.match(new RegExp('^  (?:async )?function ' + name + '\\(\\) \\{[\\s\\S]*?^  \\}', 'm'));
  assert.ok(match, name);
  return match[0];
}).join('\n');

function setup() {
  const scripts = [], calls = [], views = [], retry = {};
  const modal = new Set(['hidden']);
  const nodes = {
    famModal: { classList: { add: c => modal.add(c), remove: c => modal.delete(c) } },
    famView: { querySelector: selector => { assert.equal(selector, 'button'); return retry; } },
    famBack: { classList: { add() {} } }, famNewView: { classList: { add() {} } },
    famBtn: { focus() {} }, famClose: { focus() {} }, famTitle: {},
  };
  nodes.famView.classList = { remove() {} };
  let expire;
  const context = vm.createContext({
    window: {}, acctReady: true, $: id => nodes[id], tr: s => s,
    document: { createElement: () => ({ remove() {} }), head: { appendChild: s => scripts.push(s) } },
    setTimeout: cb => { expire = cb; }, clearTimeout() {},
    rpc: async fn => { calls.push(fn); return []; },
    famLoad: () => context.rpc('my_families'), famSetRooms() {}, famShow: view => views.push(view),
  });
  const menu = vm.runInContext('let famStack = [], famMenu = null, famMenuLoading = null;\n' +
    handlers + '\n({open: openFam, close: famClose})', context);
  return {
    ...menu, scripts, calls, views, retry, view: nodes.famView, hidden: () => modal.has('hidden'),
    timeout: () => expire(),
    deliver(script) { vm.runInContext(source, context); script.onload(); },
  };
}

test('部屋のJSを起動時の必須スクリプトにしない', () => {
  assert.doesNotMatch(html, /<script\b[^>]*\bsrc=["'](?:\.\/)?family\/menu-requests\.js/i);
});

for (const failure of ['通信失敗', 'タイムアウト', 'JSの中身が空']) {
  test(failure + 'でも一覧を取得せず、同じ画面で再試行できる', async () => {
    const a = setup();
    const first = a.open();
    const script = a.scripts[0];
    assert.match(script.src, /^family\/menu-requests\.js(\?|$)/);
    if (failure === '通信失敗') script.onerror();
    else if (failure === 'タイムアウト') a.timeout();
    else script.onload();
    await first;
    assert.match(a.view.innerHTML, /もう一度読み込む/);
    assert.deepEqual(a.calls, []);
    const retry = a.retry.onclick();
    a.deliver(a.scripts[1]);
    await retry;
    if (failure === 'タイムアウト') a.deliver(script);
    assert.deepEqual(a.calls, ['my_families']);
    assert.deepEqual(a.views, ['list']);
    a.close();
    await a.open();
    assert.equal(a.scripts.length, 2);
    assert.deepEqual(a.views, ['list', 'list']);
  });
}

test('読み込み中に閉じて開き直しても、JSも一覧も一度だけ取得する', async () => {
  const a = setup();
  const first = a.open();
  a.close();
  const second = a.open();
  assert.equal(a.scripts.length, 1);
  a.deliver(a.scripts[0]);
  await Promise.all([first, second]);
  assert.deepEqual(a.calls, ['my_families']);
  assert.deepEqual(a.views, ['list']);
});

for (const success of [true, false]) {
  test('閉じた後にJSの取得が' + (success ? '成功' : '失敗') + 'しても画面を変えない', async () => {
    const a = setup();
    const pending = a.open();
    a.close();
    if (success) a.deliver(a.scripts[0]);
    else a.scripts[0].onerror();
    await pending;
    assert.equal(a.hidden(), true);
    assert.deepEqual(a.calls, []);
    assert.deepEqual(a.views, []);
    assert.doesNotMatch(a.view.innerHTML, /もう一度読み込む/);
  });
}
