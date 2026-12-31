// node --test tests/hatsumode-timezone.test.cjs
const test = require('node:test');
const { execFileSync } = require('node:child_process');

// 各端末のタイムゾーンを別プロセスで再現する。テストを実行するMacの時計は変更しない。
function checkDates() {
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const vm = require('node:vm');
  assert.equal(Intl.DateTimeFormat().resolvedOptions().timeZone,process.env.TZ);
  const window = {};
  const room = {}, timers = new Map();
  let now, serial = 0;
  const env = { window, document:{body:{append(){}},createElement:()=>({}),getElementById:()=>room},
    Date:class extends Date { constructor(...args){super(...(args.length ? args : [now]))} } };
  for (const file of ['catalog','event']) {
    vm.runInNewContext(fs.readFileSync('hatsumode/'+file+'.js','utf8'),env);
  }
  const h = window.Hatsumode;
  Object.assign(window,{ HTMLDialogElement:class{}, HatsumodeArt:{}, createHatsumodeVisit:()=>({}),
    addEventListener(){}, setTimeout(fn,ms){timers.set(++serial,{fn,ms});return serial},
    clearTimeout(id){timers.delete(id)} });
  const old = {year:2026,day:12,id:'ise',animal:'usagi',synced:true};
  let saved = JSON.stringify([old]);
  const storage = {getItem:()=>saved,setItem:(_,s)=>{saved=s}};
  for (const year of [2027,2028]) {
    const start = Date.parse(year+'-01-01T00:00:00+09:00');
    const end = Date.parse(year+'-01-16T00:00:00+09:00');
    now=start-1;
    const app = window.mountHatsumode({preview:false});
    assert.equal(room.hidden,true);
    assert.equal(h.receive(storage,'a',h.today(false),'izumo','tanuki'),null);
    function crossBoundary(time,hidden) {
      const timer=[...timers.values()].find(t=>t.ms===1);
      assert.ok(timer,'境界で入口を更新する');
      timers.clear(); now=time; timer.fn();
      assert.equal(room.hidden,hidden);
    }
    crossBoundary(start,false);
    for (const [time,place,day] of [[start,'izumo',1],[start+86400000,'meiji',2],[end-1,'senso',15]]) {
      now=time; app.refresh();
      assert.equal(room.hidden,false);
      const {entry} = h.receive(storage,'a',h.today(false),place,'tanuki');
      assert.equal(entry.year,year);
      assert.equal(entry.day,day);
    }
    crossBoundary(end,true);
    const before = saved;
    assert.equal(h.receive(storage,'a',h.today(false),'ise','tanuki'),null);
    assert.equal(saved,before);
  }
  assert.deepEqual(JSON.parse(saved).at(-1),old);
  assert.equal(JSON.parse(saved).length,7);
  const before = saved;
  const repeat = h.receive(storage,'a',new Date('2026-01-14T00:00:00+09:00'),'ise','tanuki');
  assert.equal(repeat.repeat,true);
  assert.equal(saved,before);
  const preview = h.receive({getItem:()=>null,setItem(){}},'preview',h.today(true),'ise','tanuki');
  assert.equal(h.label(preview.entry),'2027年1月1日');
}
for (const TZ of ['Asia/Tokyo','America/Los_Angeles','Europe/Paris','Pacific/Kiritimati']) {
  test(TZ+' でも日本時間で初詣の入口・参拝年・日付を判定し、過去の記録と元日プレビューを維持',()=>{
    execFileSync(process.execPath,['-e','('+checkDates.toString()+')()'],{
      cwd:require('node:path').join(__dirname,'..'), env:{...process.env,TZ},stdio:'pipe'
    });
  });
}
