// node --test tests/passphrase.test.cjs
// 実アカウントや通信は使わず、index.html の入力処理をそのまま実行する。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const init = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .find(([, code]) => code.includes('window.JAPANESE_ONLY ='));
assert.ok(init, '言語の初期設定が見つかりません');
const start = html.indexOf('const WORDS = [');
const end = html.indexOf("document.querySelectorAll('[data-chips]')", start);
assert.ok(start >= 0 && end > start, 'あいことばの変換処理が見つかりません');

const context = vm.createContext({ window: {}, location: { search: '?lang=en' } });
vm.runInContext(init[1], context);
assert.equal(context.window.LANG, 'ja');
const normPass = vm.runInContext(
  "const LANG = window.LANG;\n" + html.slice(start, end) + "\nnormPass", context
);

// 日本語固定前（a510071）の各言語の辞書と normPass で確認した、テスト用の6語。
// 期待値は現行の変換処理から生成しない。旧スペイン語版は2語をひらがなに変換していた。
const cases = [
  ['英語', 'human satoshi abandon ability able about', 'human・satoshi・abandon・ability・able・about'],
  ['スペイン語', 'manga sauna tango satán titán ábaco', 'manga・sauna・tango・さたん・ちたん・abaco'],
  ['フランス語', 'chien kimono tatami abaisser abandon abdiquer', 'chien・kimono・tatami・abaisser・abandon・abdiquer'],
  ['ポルトガル語', 'sonata abacate abaixo abalar abater abduzir', 'sonata・abacate・abaixo・abalar・abater・abduzir'],
  ['イタリア語', 'abaco abbaglio abbinato abete abisso abolire', 'abaco・abbaglio・abbinato・abete・abisso・abolire'],
  ['韓国語', '가격 가끔 가난 가능 가득 가르침', '가격・가끔・가난・가능・가득・가르침'],
  ['中国語（簡体字）', '这 为 个 国 时 来', '这・为・个・国・时・来'],
  ['中国語（繁体字）', '這 為 個 國 時 來', '這・為・個・國・時・來'],
  ['スペイン語の重複語だけの組み合わせ', 'manga sauna satán titán tango tango', 'manga・sauna・さたん・ちたん・tango・tango'],
];

for (const [language, input, expected] of cases) {
  test(language + 'のあいことばが旧版と一致する', () => {
    assert.equal(normPass(input), expected);
    assert.equal(normPass(input.toUpperCase().normalize('NFD').replaceAll(' ', '、')), expected);
    assert.equal(normPass(expected), expected, '保存済みの形で再入力しても変わらない');
  });
}

test('日本語のローマ字入力では重複語もひらがなに変換する', () => {
  assert.equal(normPass('aisatsu manga sauna tango kimono tatami'), 'あいさつ・まんが・さうな・たんご・きもの・たたみ');
});
