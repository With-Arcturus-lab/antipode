// node --test tests/calendar.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const html = read('index.html');
const script = new vm.Script(read('calendar.js'), { filename: 'calendar.js' });
function load(intl = Intl) {
  const window = {};
  script.runInNewContext({ window, Intl: intl, URLSearchParams });
  return window.AntipodeCalendar;
}
const calendar = load();
const local = (month, day, hour = 0) => new Date(2026, month - 1, day, hour);
const before = d => new Date(d.getTime() - 1);

test('現地の月の境界で季節が変わり、南半球は半年ずれる', () => {
  for (const [month, north, south] of [[3,'spring','autumn'], [6,'summer','winter'], [9,'autumn','spring'], [12,'winter','summer']]) {
    const start = local(month, 1);
    for (const [flag, want] of [[false, north], [true, south]]) {
      assert.notEqual(calendar.at(before(start), { south: flag }).season, want);
      assert.equal(calendar.at(start, { south: flag }).season, want);
    }
  }
  for (const tz of ['Australia/Sydney','Pacific/Auckland','America/Sao_Paulo','Africa/Johannesburg']) assert.ok(calendar.isSouth(tz));
  for (const tz of ['Asia/Tokyo','Europe/Paris','America/New_York','UTC','']) assert.ok(!calendar.isSouth(tz));
});

test('現地時刻の朝・午後・夜と日付の切り替わりを時計の変更なしで確認できる', () => {
  for (const [hour,prev,next] of [[0,'night','night'],[6,'night','morning'],[12,'morning','afternoon'],[18,'afternoon','night']]) {
    const t = local(1, 1, hour);
    assert.equal(calendar.at(before(t)).timeOfDay, prev);
    assert.equal(calendar.at(t).timeOfDay, next);
  }
});

test('年越しと三が日では南北で飾りが異なり、しぐさは両方で同じ期間だけ使える', () => {
  const eve = new Date(2025, 11, 31), start = local(1, 1), end = local(1, 4);
  for (const south of [false,true]) {
    const view = date => {
      const { decoration, activity } = calendar.at(date, { south });
      return [decoration, activity];
    };
    assert.deepEqual(view(before(eve)), [null,null]);
    assert.deepEqual(view(eve), ['new_year',null]);
    assert.deepEqual(view(before(start)), ['new_year',null]);
    for (const d of [start,before(end)]) assert.deepEqual(view(d), [south ? 'new_year' : 'shogatsu','shogatsu']);
    assert.deepEqual(view(end), [null,null]);
  }
});

test('固定日の飾りは開始時刻から最終日の終わりまで表示する', () => {
  for (const [name,month,first,last] of [['valentine',2,10,14],['halloween',10,25,31],['holiday',12,18,25]]) {
    const start = local(month,first), end = local(month,last + 1);
    assert.equal(calendar.at(before(start)).decoration,null);
    assert.equal(calendar.at(start).decoration,name);
    assert.equal(calendar.at(before(end)).decoration,name);
    assert.equal(calendar.at(end).decoration,null);
  }
});

test('端末の中国暦とイスラム暦に合わせて、旧正月は前日から5日間、イードは当日から4日間', () => {
  for (const [cal,key,month,lead] of [['chinese','lunar_new_year',1,1],['islamic-umalqura','eid_al_fitr',10,0]]) {
    const f = new Intl.DateTimeFormat('en-u-ca-' + cal, { month:'numeric',day:'numeric',timeZone:'UTC' });
    if (f.resolvedOptions().calendar !== cal) continue;
    // テスト環境の暦で初日を探す。ICUの版によって変わる西暦の日付を固定しない。
    const day = Array.from({length:120}, (_,i) => i+1).find(n => {
      const parts = f.formatToParts(Date.UTC(2026,0,n,12));
      return Number(parts.find(p=>p.type==='month').value) === month && Number(parts.find(p=>p.type==='day').value) === 1;
    });
    assert.ok(day);
    const start = local(1, day-lead), end = local(1, day+4);
    assert.notEqual(calendar.at(before(start)).decoration,key);
    assert.equal(calendar.at(start).decoration,key);
    assert.equal(calendar.at(before(end)).decoration,key);
    assert.notEqual(calendar.at(end).decoration,key);
  }
});

test('端末の暦が利用できない場合も固定日の判定は動作する', () => {
  const fallback = load({});
  assert.equal(fallback.at(local(2,17)).decoration,null);
  assert.equal(fallback.at(local(10,31)).decoration,'halloween');
  assert.equal(fallback.options('').south,false);
});

test('新月・上弦・満月・下弦で光る割合と向きを確認し、基準日より前も計算できる', () => {
  const epoch = Date.parse('2000-01-06T18:12:57.600Z');
  for (const [fraction,lit] of [[0,0],[0.25,0.5],[0.5,1],[0.75,0.5],[-0.25,0.5]]) {
    const d = new Date(epoch + fraction * 29.530588853 * 86400000);
    const n = calendar.at(d).moon, s = calendar.at(d,{south:true}).moon;
    assert.ok(Math.abs(n.lit-lit)<1e-7 && Math.abs(s.lit-lit)<1e-7);
    assert.equal(s.phase,n.phase);
    assert.equal(s.direction,1-n.direction);
    if (fraction) assert.ok(Math.abs(n.phase-(fraction+1)%1)<1e-7);
  }
});

test('表示確認用の指定は debug=1 のときだけ有効で、月の範囲外や不明な行事を無視する', () => {
  const view = q => calendar.at(local(1,2),calendar.options('?'+q));
  const params = 'season=summer&event=none&moon=.25';
  assert.deepEqual(view('debug=0&'+params),view(''));
  const v = view('debug=1&'+params);
  assert.equal(v.season,'summer');
  assert.equal(v.decoration,null);
  assert.equal(v.activity,null);
  assert.equal(v.moon.phase,0.25);
  assert.equal(view('debug=1&moon=1').moon.phase,0);
  for(const x of ['1.1','','1e-1','-1','0.5x']) assert.equal(view('debug=1&moon='+x).moon.phase,view('').moon.phase);
  for(const x of ['__proto__','toString','other']) assert.equal(view('debug=1&event='+x).activity,null);
});

test('calendar.js 取得失敗時に再読み込みボタンを案内する', () => {
  const app = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([, js]) => js.includes('window.AntipodeGeo'));
  assert.match(html.slice(0,app.index), /<script src="calendar\.js\?v=\d+"><\/script>/);
  const button = {}, start = { querySelector: () => button };
  let reloads = 0;
  vm.runInNewContext(app[1], {
    window: { AntipodeGeo:{}, createAntipodeAudio(){}, createAnimalAnimations(){} },
    document: { getElementById: () => start }, getComputedStyle: () => ({display:'none'}),
    location: { reload() { reloads++; } },
  });
  assert.match(start.innerHTML,/季節と月の表示/);
  button.onclick();
  assert.equal(reloads,1);
});

function section(from,to) {
  const i = html.indexOf(from), j = html.indexOf(to,i);
  assert.ok(i >= 0 && j > i,from);
  return html.slice(i,j);
}

test('お正月の終了時に、自分と他端末の子が通常のしぐさに戻る。とっておきの部屋には持ち込まない', () => {
  const actors = new Map();
  const ctx = vm.createContext({
    actors, hall:'coffee', scene:'coffee', sky:{activity:null}, myMode:'meal',
    tr:s=>s, renderModeBar(){}, setMyMode(k){ctx.myMode=k;},
    animations:{preload(){},hasSheet:()=>true}, coffeeCols:m=>m.loop, CM:{meal:{loop:[0]},gaze:{loop:[0]},work:{loop:[0]}},
    actorFrames(a,cols,ms,loop,done,sheet){a.sheet=sheet;}, modeOf:k=>({i:k}),
  });
  vm.runInContext(section('  const EVENT_MODES =','  function actorWalk('),ctx);
  ctx.evRefresh();
  ctx.sky = calendar.at(local(1,1));
  ctx.evRefresh();
  assert.equal(ctx.myMode,'mochi');
  const icon = {};
  const other = {el:{querySelector:()=>icon}, flip:{classList:{remove(){}}},iconShown:true};
  actors.set('other',other);
  ctx.setActorMode(other,'mochi',false);
  assert.equal(other.sheet,'ev_shogatsu');
  ctx.myMode='mochitsuki';
  ctx.sky = calendar.at(local(1,4));
  ctx.evRefresh();
  assert.equal(ctx.myMode,'gaze');
  assert.equal(other.sheet,'cm');
  assert.equal(icon.textContent,'meal');
  ctx.hall='family';
  ctx.sky = calendar.at(local(1,2));
  ctx.evRefresh();
  ctx.setActorMode(other,'mochi',false);
  assert.equal(other.sheet,'cm');
  assert.equal(ctx.myMode,'gaze');
});

test('日付変更前のGIFが遅れて届いても、イベント終了後の背景を上書きしない', async () => {
  const pending = [];
  const ctx = vm.createContext({
    window:{AntipodeCalendar:calendar}, location:{search:''}, matchMedia:()=>({matches:false}),
    document:{createElement:()=>({getContext(){}})},scene:'room',
    fetch:()=>new Promise(ok=>pending.push(()=>ok({arrayBuffer:async()=>new ArrayBuffer(0)}))),
    gifuct:{parseGIF:()=>({frames:[{image:true}]})},
  });
  vm.runInContext(section('  const gifs = {};','  async function loadGifs()')+
    'this.current = () => gifs.coffee?.file; this.show = value => { sky = value; };',ctx);
  const cv = {dataset:{gif:'coffee'},getContext(){}};
  ctx.show(calendar.at(local(1,3)));
  const old = ctx.loadGif(cv);
  ctx.show(calendar.at(local(1,4)));
  const current = ctx.loadGif(cv);
  pending[1]();await current;
  pending[0]();await old;
  assert.equal(ctx.current(),'lounge_winter.gif?v=1');
});

test('屋外の絵の変換が前後しても、季節や月が過去の表示に戻らない', () => {
  const conversions = [], images = [], pano = {style:{}};
  const ctx = vm.createContext({
    sky: calendar.at(local(2,28)), $:()=>pano, MOON_SPOTS:{}, moonDraw(){}, moonErase(){},
    Image:class { constructor(){images.push(this);} },
    document:{createElement:()=>({getContext:()=>({drawImage(){}}),toBlob:cb=>conversions.push(cb)})},
    URL:{createObjectURL:blob=>blob, revokeObjectURL(){}},
  });
  vm.runInContext(section('  function panoFile()', '  function moonRefresh()'),ctx);
  for (const date of [local(2,28),local(3,1),local(3,2)]) {
    ctx.sky = calendar.at(date);
    ctx.moonPano();
    images.at(-1).onload();
  }
  conversions[2]('today');
  conversions[1]('yesterday');
  conversions[0]('winter');
  assert.equal(pano.style.backgroundImage,'url(today)');
});
