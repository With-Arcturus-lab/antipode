const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('共通CSSを旅先用CSSより先に読み込み、画像をCSSからの相対パスで参照できる', () => {
  const links = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"?]+)[^"]*"[^>]*>/g)];
  const paths = links.map(m => m[1]);
  const app = paths.indexOf('app.css');
  assert.ok(app >= 0 && app < paths.indexOf('travel/guide.css'));
  const css = fs.readFileSync(path.join(root, paths[app]), 'utf8');
  for (const [, file] of css.matchAll(/url\(\s*["']?([^"')?#\s]+)/g)) {
    if (/^(?:data:|https?:)/.test(file)) continue;
    assert.ok(!file.startsWith('/') && fs.existsSync(path.join(root, path.dirname(paths[app]), file)), file);
  }
});

test('共通CSSの取得失敗時は画面全体を再読み込みの案内に切り替える', () => {
  const app = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([, js]) => js.includes('window.AntipodeGeo'));
  const button = {};
  const body = { querySelector: selector => selector === 'button' && button };
  let reloads = 0;
  vm.runInNewContext(app[1], {
    window: { AntipodeGeo: {} },
    document: { body, getElementById: id => ({ id }) },
    getComputedStyle: el => { assert.equal(el.id, 'story'); return { display: 'block' }; },
    location: { reload: () => reloads++ },
  });
  assert.match(body.innerHTML, /もう一度読み込む/);
  assert.equal(reloads, 0);
  button.onclick();
  assert.equal(reloads, 1);
});
