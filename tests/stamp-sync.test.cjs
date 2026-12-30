// node --test tests/stamp-sync.test.cjs
// 通信を手動で完了させ、再帰があっても次の応答を返さずに検出する。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { setImmediate: nextTurn } = require('node:timers/promises');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('  // スタンプ帳', html.indexOf("  $('tiChange').addEventListener"));
const end = html.indexOf("  $('openStamps').addEventListener", start);
assert.ok(start >= 0 && end > start, 'スタンプ帳の表示処理が見つかりません');

function album() {
  const classes = new Set(['hidden']);
  const nodes = {
    stampModal: { classList: { add: k => classes.add(k), remove: k => classes.delete(k), contains: k => classes.has(k) } },
    stampSummary: {}, stampGrid: { children: [] },
  };
  const records = { 'GB-ロンドン': '2025-01-03' };
  const reads = [];
  const open = vm.runInNewContext(html.slice(start, end) + '\nopenStamps', {
    $: id => nodes[id], document: { activeElement: null }, guide: null,
    CITIES: [{ id: 'GB-ロンドン', n: 'ロンドン', cc: 'GB' }, { id: 'FR-パリ', n: 'パリ', cc: 'FR' }],
    loadStamps: () => ({ ...records }), stampTotal: () => Object.keys(records).length,
    flag: cc => cc, tr: (_, n) => String(n),
    pullRecords: () => new Promise(resolve => reads.push(resolve)),
  });
  return {
    open, reads, records, close: () => classes.add('hidden'),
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
