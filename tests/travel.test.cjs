// node --test tests/travel.test.cjs （外部パッケージ・ネット接続不要）
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read('travel/' + file + '.json'));
const cities = JSON.parse(read('index.html').match(/const CITIES = (\[.*?\]);/s)[1]);
const places = cities.map(c => ({...c, id: c.cc + '-' + c.n}));
const rows = json('places');
const env = {window: {}, URL};
vm.runInNewContext(read('travel/catalog.js'), env);
const { build, pick } = env.window.TravelCatalog;

test('公開する旅先は既存IDで日英ともに完成し、画像が存在する', () => {
  assert.equal(new Set(places.map(p => p.id)).size, places.length);
  assert.ok(rows.some(row => row.ready));
  for (const locale of ['ja', 'en']) {
    const data = json('locales/' + locale);
    const {cards, errors} = build(places, rows, data);
    assert.equal(errors.length, 0, locale + ' ' + errors.join(' / '));
    assert.equal(cards.size, rows.filter(row => row.ready).length);
    for (const card of cards.values()) {
      for (const file of [card.illustration, card.stamp]) {
        const info = fs.statSync(path.join(root, file));
        assert.ok(info.isFile() && info.size > 0, file);
        assert.ok(fs.readdirSync(path.join(root, path.dirname(file))).includes(path.basename(file)), file);
      }
    }
  }
});

const base = rows.find(row => row.ready);
const sample = json('locales/ja')[base.id];
const extra = {...base, id:places.find(p => p.id !== base.id).id};
const copy = {[base.id]: sample, [extra.id]: {...sample, discovery:'Test'}};
test('別のIDの追加で共通処理を再利用でき、下書きは表示されない', () => {
  const {cards} = build(places, [base,extra], copy);
  assert.equal(cards.get(extra.id).copy.discovery, 'Test');
  assert.equal(cards.get(extra.id).place, places.find(p => p.id === extra.id));
  assert.equal(build(places, [base,{...extra,ready:false}], copy).cards.size,1);
});
test('不備のある1件だけを除外する', () => {
  const broken = [
    [{...extra, id:'unknown'}], [extra,extra], [{...extra,stamp:'../secret.png'}],
    [{...extra,illustration:['illustrations/a.webp']}],
    [{...extra,sources:{x:'javascript:alert(1)'}}]
  ];
  for (const changes of broken) {
    const {cards,errors} = build(places,[base,...changes],copy);
    assert.ok(errors.length);
    assert.deepEqual([...cards.keys()], [base.id]);
  }
  for (const invalid of [null, {}, {...sample,postcard:' '}, {...sample,links:{}}]) {
    const data = {...copy,[extra.id]:invalid};
    assert.deepEqual([...build(places,[base,extra],data).cards.keys()], [base.id]);
  }
  assert.equal(pick(build(places, null, {}).cards, new Date()), null);
});
test('端末の暦で一日一件。途中追加・言語切替・保存禁止・日付変更に対応する', () => {
  const two = build(places,[base,extra],copy).cards;
  let value;
  const store = {getItem:()=>value,setItem:(_,v)=>{value=v}};
  const d1 = new Date(2026,2,8,0,1), d2 = new Date(2026,2,9,0,1);
  const first = pick(two,d1,store);
  const reversed = new Map([...two].reverse());
  assert.equal(pick(reversed,new Date(2026,2,8,23,59),store), first);
  assert.notEqual(pick(two,d2,store), first);
  const other = [...two.values()].find(card=>card!==first);
  const justOther = new Map([[other.place.id,other]]);
  assert.equal(pick(justOther,d1,store),other);
  assert.equal(pick(two,d1,store),other);
  const blocked = {getItem(){throw Error()},setItem(){throw Error()}};
  assert.equal(pick(two,d1,blocked),first);
});

test('未登録と非掲載はお便り準備中。公開されたら同じ場所IDで切手に切り替わる', () => {
  const before = build(places, [base], { [base.id]:sample });
  assert.equal(before.pending.has(extra.id), true);
  assert.equal(before.pending.has(base.id), false);
  const held = build(places, [base,{...extra,ready:false}], copy);
  assert.equal(held.pending.has(extra.id), true);
  assert.equal(held.cards.has(extra.id), false);
  const after = build(places, [base,extra], copy);
  assert.equal(after.pending.has(extra.id), false);
  assert.equal(after.cards.get(extra.id).place.id, extra.id);
});

test('一覧を取得できない場合や登録原稿に不備がある場合は準備中と誤表示しない', () => {
  assert.equal(build(places, null, {}).pending.size, 0);
  const broken = build(places, [base,extra], {[base.id]: sample});
  assert.equal(broken.pending.has(extra.id), false);
  assert.equal(broken.cards.has(extra.id), false);
});

test('ホバートとマナウスは旧地点と別の記録として扱い、旧記録を消さずに集計から外す', () => {
  const {cards,pending} = build(places,rows,json('locales/ja'));
  const retired = ['AU-ウルル','BR-リオデジャネイロ'];
  const saved = {'antipode':'2026-01-01'};
  for (const id of retired) {
    assert.ok(!cards.has(id) && !pending.has(id));
    saved[id] = '2026-01-02';
  }
  const definition = read('index.html').match(/const stampTotal = [^;]+;/)[0];
  const total = vm.runInNewContext(definition + ' stampTotal', {CITIES:places, loadStamps:()=>saved});
  assert.equal(total(),0);
  const additions = [
    ['AU-ホバート',-42.88,147.33,'Australia/Hobart'],
    ['BR-マナウス',-3.10,-60.03,'America/Manaus']
  ];
  for (const [id,lat,lon,tz] of additions) {
    const city = cards.get(id).place;
    assert.deepEqual([city.lat,city.lon,city.tz],[lat,lon,tz]);
    assert.equal(saved[id],undefined);
    saved[id] = '2026-02-01';
  }
  assert.equal(total(),2);
  assert.equal(total({[additions[0][0]]:'2026-02-01'}),1);
  for (const id of retired) assert.equal(saved[id],'2026-01-02');
});

test('シェア対象となる公開切手には制作記録の画像リンクがある', () => {
  const artwork = read('travel/ARTWORK.md');
  for (const row of rows.filter(row => row.ready)) {
    assert.ok(artwork.includes('](' + row.stamp + ')'), row.id + ' ' + row.stamp);
  }
});

test('公開切手の旅先名を英語の投稿文にも使える', () => {
  const window = {};
  vm.runInNewContext(read('lang_en.js'), {window});
  for (const row of rows.filter(row => row.ready)) {
    const place = places.find(p => p.id === row.id);
    assert.ok(window.I18N[place.n]?.trim(), row.id + ' の英語名がありません');
  }
});
