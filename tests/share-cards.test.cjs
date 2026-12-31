const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const file = p => path.join(__dirname,'..',p);
const read = p => fs.readFileSync(file(p),'utf8');
const env = read('config.js').match(/name:\s*['"](test|production|prod)['"]/)[1];
const base = 'https://with-arcturus-lab.github.io/antipode' + (env === 'test' ? '-test' : '') + '/';
const window = {ANTIPODE_ENV:{name:env}};
for (const p of ['share/cards.js','hatsumode/catalog.js']) vm.runInNewContext(read(p),{window});
const {AntipodeCards:c,Hatsumode:h} = window;
function check(key) {
  const url = base+'share/'+key;
  assert.equal(c.link(key),url+'.html');
  const doc = read('share/'+key+'.html');
  for (const tag of [
    'property="og:url" content="'+url+'.html"',
    'property="og:image" content="'+url+'.jpg"',
    'name="twitter:image" content="'+url+'.jpg"',
    'name="twitter:card" content="summary_large_image"',
    'href="'+base+'"'
  ]) assert.ok(doc.includes(tag),key+' '+tag);
  assert.doesNotMatch(doc,/<script|supabase|[?&](invite|user|id)=/i);
  const jpg = fs.readFileSync(file('share/'+key+'.jpg'));
  const start = jpg.indexOf(Buffer.from([255,192]));
  assert.ok(start>0 && jpg.length<5000000,key);
  assert.deepEqual([jpg.readUInt16BE(start+7),jpg.readUInt16BE(start+5)],[1200,600],key);
  return doc;
}
test('公開切手ごとに専用ページと1200×600のカードがある',()=>{
  const seen = new Set();
  for(const row of require('../travel/places.json').filter(r=>r.ready)) {
    const key = c.stamp('travel/'+row.stamp);
    assert.ok(key && !seen.has(key),row.id);
    seen.add(key);
    assert.ok(check(key).includes(row.id.slice(3)),key);
  }
  assert.equal(c.stamp('travel/stamps/a.webp?invite=test'),null);
});
test('全参拝先で共通の絵馬カードを使い、社寺名・日付・個人情報をXに渡さない',()=>{
  for(const year of [...c.years,2099]) for(const animal of h.animals) {
    const key = c.ema({year,animal});
    const doc = check(key);
    for(const {id,name} of h.places) {
      const entry = {year,animal,id,day:15,account:'PRIVATE',invite:'SECRET',lat:35.88};
      assert.equal(c.ema(entry),key);
      const text = h.post(entry);
      const intent = new URL(c.intent(text,key));
      assert.equal(intent.origin+intent.pathname,'https://x.com/intent/tweet');
      assert.equal(intent.searchParams.get('text'),text);
      assert.equal(intent.searchParams.get('url'),c.link(key));
      const publicData = text + doc + decodeURIComponent(intent.href);
      assert.ok(!publicData.includes(name) && !publicData.includes(id),id);
      assert.doesNotMatch(publicData,/1月15日|PRIVATE|SECRET|35\.88/);
    }
  }
});
test('絵馬の画像とページに社寺別の書き出しを含めない',()=>{
  const keys = ['winter',...c.years.flatMap(y=>h.animals.map(a=>y+'-'+a))];
  const files = keys.flatMap(k=>[k+'.html',k+'.jpg']).sort();
  assert.deepEqual(fs.readdirSync(file('share/ema')).sort(),files);
});
