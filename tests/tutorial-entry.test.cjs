// 初回のドア・招待・メニューは、同じ練習に進むとは限らない。
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { setImmediate: nextTurn } = require('node:timers/promises');
const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

function section(start, end) {
  const i = html.indexOf(start), j = html.indexOf(end, i);
  assert.ok(i >= 0 && j > i, start);
  return html.slice(i, j);
}

function setup({ invitedRoom = null, done = false } = {}) {
  const calls = [], buttons = new Map();
  const $ = id => {
    if (!buttons.has(id)) {
      const tag = html.match(new RegExp('<[^>]* id="' + id + '"[^>]*>'));
      assert.ok(tag, id);
      const classes = new Set((tag[0].match(/class="([^"]+)"/)?.[1] || '').split(' '));
      buttons.set(id, {
        classList: {
          add: c => classes.add(c), remove: c => classes.delete(c),
          toggle: (c, on) => on ? classes.add(c) : classes.delete(c),
          contains: c => classes.has(c),
        },
        addEventListener(type, fn) { this[type] = fn; },
      });
    }
    return buttons.get(id);
  };
  const ctx = {
    $, invitedRoom, clearTimeout, document: { body: { classList: { remove() {} } } },
    localStorage: { getItem: key => key === 'antipode-tutor-done' && done ? '1' : null },
    needWorld: async () => { calls.push('location'); return false; },
    markSeen() {}, doorOut: () => calls.push('outside'), askCompass: () => calls.push('compass'),
    startTutor: (first = false) => calls.push(first ? 'first' : 'practice'),
  };
  vm.runInNewContext(section("  $('roomDoor').addEventListener('click'", '  function loadSeen()') +
    section("  $('tutorAgain').addEventListener", "  $('storyAgain').addEventListener"), ctx);
  return { calls, click: id => $(id).click({ stopPropagation() {} }), hidden: id => $(id).classList.contains('hidden') };
}

test('初回のドア・窓の星・案内からは、位置情報を断っても初回の練習に進める', async () => {
  for (const entry of ['roomDoor', 'roomStar', 'doorCall']) {
    const ui = setup();
    ui.click(entry);
    await nextTurn();
    assert.deepEqual(ui.calls, ['location', 'first'], entry);
  }
});

test('招待を開いた人と練習済みの人はドアから直接外出する', () => {
  for (const options of [{ invitedRoom: 'room' }, { done: true }]) {
    const ui = setup(options);
    ui.click('roomDoor');
    assert.deepEqual(ui.calls, ['outside']);
  }
});

test('メニューの練習は、説明から戻るだけでは許可を求めず、開始時だけコンパスを使う', () => {
  const ui = setup();
  ui.click('tutorAgain');
  assert.equal(ui.hidden('tutAsk'), false);
  assert.equal(ui.hidden('tutAskUse'), false);
  ui.click('tutAskUseBack');
  assert.equal(ui.hidden('tutAsk'), true);
  assert.deepEqual(ui.calls, []);
  ui.click('tutorAgain');
  ui.click('tutAskStart');
  assert.equal(ui.hidden('tutAsk'), true);
  assert.deepEqual(ui.calls, ['compass', 'practice']);
});
