// node --test tests/stamp-sync.test.cjs
// 通信を手動で完了させ、再帰があっても次の応答を返さずに検出する。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { setImmediate: nextTurn } = require('node:timers/promises');

const script = fs.readFileSync(path.join(__dirname, '..', 'travel', 'album.js'), 'utf8');

function album() {
  const classes = new Set(['hidden']);
  const nodes = {
    stampModal: { classList: { add: k => classes.add(k), remove: k => classes.delete(k), contains: k => classes.has(k) } },
    stampSummary: {}, stampGrid: { children: [], contains: el => !!el && nodes.stampGrid.children.includes(el) }, openStamps: {}, closeStamps: {},
  };
  const records = { 'GB-ロンドン': '2025-01-03' };
  const reads = [], failures = [];
  for (const node of Object.values(nodes)) node.addEventListener = () => {};
  const env = { window: {}, document: { activeElement: null } };
  vm.runInNewContext(script, env);
  const { open, resume } = env.window.createStampAlbum({
    $: id => nodes[id], guide: null,
    places: [{ id: 'GB-ロンドン', n: 'ロンドン', cc: 'GB' }, { id: 'FR-パリ', n: 'パリ', cc: 'FR' }],
    loadStamps: () => ({ ...records }), stampTotal: () => Object.keys(records).length,
    flag: cc => cc, tr: (_, n) => String(n),
    pullRecords: () => new Promise((resolve, reject) => { reads.push(resolve); failures.push(reject); }),
  });
  return {
    open, resume, reads, records, nodes, document: env.document,
    reject: () => failures.at(-1)(new Error('offline')),
    close: () => classes.add('hidden'),
    hidden: () => classes.has('hidden'), count: () => nodes.stampSummary.textContent,
    async finish(ok) { reads.at(-1)(ok); await nextTurn(); },
  };
}

test('開くと保存済みの記録を先に表示し、同期後は再取得せず件数を更新する', async () => {
  const a = album();
  a.open();
  assert.equal(a.hidden(), false);
  assert.equal(a.count(), '1');
  assert.equal(a.reads.length, 1);
  a.records['FR-パリ'] = '2026-12-30';
  await a.finish(true);
  assert.equal(a.reads.length, 1);
  assert.equal(a.count(), '2');
  assert.equal(a.records['GB-ロンドン'], '2025-01-03');
  a.close();
  a.open();
  assert.equal(a.reads.length, 2);
  await a.finish(true);
  assert.equal(a.reads.length, 2);
});

test('同期中に閉じて開き直しても通信は重複せず、最新の記録を表示する', async () => {
  const a = album();
  a.open();
  a.close();
  a.open();
  assert.equal(a.reads.length, 1);
  a.records['FR-パリ'] = '2026-12-30';
  await a.finish(true);
  assert.equal(a.count(), '2');
  assert.equal(a.reads.length, 1);
});

test('閉じた後の応答で開き直さず、次に開いたときに更新する', async () => {
  const a = album();
  a.open();
  a.close();
  a.records['FR-パリ'] = '2026-12-30';
  await a.finish(true);
  assert.equal(a.hidden(), true);
  assert.equal(a.count(), '1');
  a.open();
  assert.equal(a.count(), '2');
  assert.equal(a.reads.length, 2);
  await a.finish(true);
  assert.equal(a.reads.length, 2);
});

test('同期失敗時は保存済みの表示を保ち、次に開いたときだけ再試行する', async () => {
  const a = album();
  a.open();
  await a.finish(false);
  assert.equal(a.reads.length, 1);
  assert.equal(a.count(), '1');
  assert.equal(a.hidden(), false);
  a.close();
  a.open();
  await a.finish(true);
  assert.equal(a.reads.length, 2);
});

test('切手の詳細で同期が完了したら、一覧に戻るときにだけ更新し、再取得しない', async () => {
  const a = album();
  a.open();
  a.close();
  a.records['FR-パリ'] = '2026-01-01';
  await a.finish(true);
  assert.equal(a.count(), '1');
  a.nodes.stampModal.classList.remove('hidden');
  a.resume(null);
  assert.equal(a.count(), '2');
  assert.equal(a.reads.length, 1);
});

test('同期後は並び順が変わっても同じ場所IDにフォーカスし、スクロール位置を保つ', async () => {
  const a = album();
  const grid = a.nodes.stampGrid;
  a.open();
  let focused;
  const cell = placeId => ({ dataset: { placeId }, focus() { focused = placeId; } });
  const old = cell('GB-ロンドン');
  grid.children = [old, cell('FR-パリ')];
  a.document.activeElement = old;
  grid.scrollTop = 90;
  Object.defineProperty(grid, 'innerHTML', { set() {
    grid.children = [cell('FR-パリ'), cell('GB-ロンドン')];
    grid.scrollTop = 0;
  } });
  await a.finish(true);
  assert.equal(focused, 'GB-ロンドン');
  assert.equal(grid.scrollTop, 90);
});

test('取得済みの場所と地球の裏側を表示し、未取得の場所は取得済みにしない', () => {
  const a = album();
  a.records.antipode = '2026-02-03';
  a.open();
  const html = a.nodes.stampGrid.innerHTML;
  assert.match(html, /data-place-id="GB-ロンドン" class="stamp got"/);
  assert.match(html, /data-place-id="FR-パリ" class="stamp"/);
  assert.match(html, /special got.*02\/03/);
});

test('通信が例外で終わっても、保存済みの切手を残し次の操作で再試行する', async () => {
  const a = album();
  const first = a.open();
  a.reject();
  await first;
  assert.equal(a.count(), '1');
  a.close();
  a.open();
  assert.equal(a.reads.length, 2);
  await a.finish(true);
});
