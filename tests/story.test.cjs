// node --test tests/story.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const pages = vm.runInNewContext(html.match(/const STORY = (\[[\s\S]*?\]);/)[1]);

test('絵本の本文・絵・点が6つで、旅は談話室ととっておきの部屋の間にある', () => {
  const book = html.slice(html.indexOf('<div id="story"'), html.indexOf('<div class="storyBtns"'));
  assert.equal(pages.length, 6);
  assert.deepEqual([...book.matchAll(/<div class="sp(\d+)/g)].map(m => Number(m[1])), [1, 2, 3, 4, 5, 6]);
  const dots = book.match(/<div class="storyDots"[^>]*>(.*?)<\/div>/s)[1];
  assert.equal(dots.match(/<i><\/i>/g).length, pages.length);
  assert.match(pages[3], /^談話室/);
  assert.equal(pages[4], 'ひとりの日は、世界のどこかへ。\n行きたい街の方を向くと、\n旅の切手がもらえます。');
  assert.match(pages[5], /^とっておきの部屋/);
});

test('絵本には掲載中の絵はがきと切手だけを使う', () => {
  const ready = JSON.parse(read('travel/places.json')).filter(row => row.ready);
  const allowed = new Set(ready.flatMap(row => [row.illustration, row.stamp]));
  const files = [...read('app.css').matchAll(/url\(travel\/((?:illustrations|stamps)\/[^)]+)\)/g)].map(m => m[1]);
  assert.ok(files.some(f => f.startsWith('illustrations/')));
  assert.ok(files.some(f => f.startsWith('stamps/')));
  for (const f of files) assert.ok(allowed.has(f), f);
});

test('旅のページの訳文が各辞書にある', () => {
  const dictionaries = fs.readdirSync(root).filter(f => /^lang_[a-z-]+\.js$/.test(f));
  assert.ok(dictionaries.length > 0);
  for (const file of dictionaries) {
    const window = {};
    vm.runInNewContext(read(file), {window});
    assert.equal(window.I18N[pages[4]]?.split('\n').length, 3, file);
  }
});
