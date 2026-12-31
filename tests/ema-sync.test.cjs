// node --test tests/ema-sync.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const env = { window:{}, setTimeout, clearTimeout, AbortController };
for (const file of ['catalog','sync']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../hatsumode',file+'.js'),'utf8'),env);
}
const h = env.window.Hatsumode;
const base = {id:'izumo',year:2027,day:1,animal:'tanuki'};
const other = {...base,id:'ise',day:15,animal:'usagi'};
function device(server) {
  const cache = new Map();
  const storage = {getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)};
  const owner = {user:'A'};
  const key = mode => owner.user+':'+mode;
  const calls = [];
  const rpc = async (method,args) => {
    assert.equal(method,'sync_ema');
    calls.push(JSON.parse(JSON.stringify(args)));
    return server(args);
  };
  const sync = env.window.createEmaSync({account:()=>owner.user,storage,key,rpc});
  return { sync, calls, storage, owner, put:(rows,mode=false)=>storage.setItem(key(mode),JSON.stringify(rows)),
    get:(mode=false)=>JSON.parse(storage.getItem(key(mode))||'[]') };
}
test('端末内の旧記録を初回に同期し、別の端末で場所・日付・動物を復元する',async()=>{
  let saved=[];
  const server=async ({p_entries})=>{if(p_entries.length) saved=p_entries;return saved};
  const a=device(server), b=device(server);
  a.put([{...base,extra:'共有しない'}]);
  assert.equal(await a.sync.run(false,true),true);
  assert.deepEqual(a.calls,[{p_user_id:'A',p_preview:false,p_entries:[base]}]);
  await a.sync.run(false,true);
  assert.equal(a.calls.length,1);
  await b.sync.run(false);
  assert.deepEqual(b.get(),[{...base,synced:true}]);
  assert.deepEqual(b.calls[0].p_entries,[]);
});
test('通常・元日プレビュー・別アカウントの絵馬を分ける',async()=>{
  const a=device(async ({p_entries})=>p_entries);
  a.put([base],true);a.put([other]);
  await a.sync.run(true);
  assert.deepEqual(a.calls[0].p_entries,[base]);
  assert.deepEqual(a.get(),[other]);
  a.owner.user='B';
  assert.deepEqual(a.get(true),[]);
  await a.sync.run(false,true);
  assert.equal(a.calls.length,1);
});
test('オフラインでも端末の絵馬を保ち、通信が戻ったら送る',async()=>{
  let connected=false;
  const a=device(async ({p_entries})=>{if (!connected) throw Error('offline');return p_entries});
  a.put([base]);
  assert.equal(await a.sync.run(false),false);assert.deepEqual(a.get(),[base]);
  connected=true;
  assert.equal(await a.sync.run(false),true);
  assert.deepEqual(a.get(),[{...base,synced:true}]);
});
test('同じ場所の最初の日付と動物をセットで保ち、翌年は別の1枚になる',async()=>{
  const a=device(async()=>[base,{...base,year:2028,animal:'yanbaru'}]);
  a.put([{...base,day:2,animal:'momonga'}]);
  await a.sync.run(false);
  assert.deepEqual(a.get(),[{...base,year:2028,animal:'yanbaru',synced:true},{...base,synced:true}]);
});
test('同期中に受け取った絵馬も1度だけ追送。重複リクエストをまとめる',async()=>{
  let done;
  const a=device(async ()=>a.calls.length===1?new Promise(r=>done=r):[base,other]);
  const first=a.sync.run(false);
  assert.equal(first,a.sync.run(false));
  a.put([other]);
  done([base]);assert.equal(await first,true);
  assert.equal(a.calls.length,2);assert.deepEqual(a.calls[1].p_entries,[other]);
  assert.deepEqual(a.get(),[{...other,synced:true},{...base,synced:true}]);
});
test('アカウント切替・削除後の遅い応答で絵馬を戻さない',async()=>{
  for (const cancel of [false,true]) {
    let done;
    const a=device(()=>new Promise(r=>done=r));
    const first=a.sync.run(false);
    if(cancel) a.sync.cancel();else a.owner.user='B';
    done([base]);assert.equal(await first,false);
    assert.deepEqual(a.get(),[]);a.owner.user='A';assert.deepEqual(a.get(),[]);
  }
});
test('未ログイン・記録の破損・不完全な応答では上書きも再送ループもしない',async()=>{
  const a=device(async()=>[]);
  a.owner.user=null;assert.equal(await a.sync.run(false),false);
  a.owner.user='A';a.storage.setItem('A:false','{');
  assert.equal(await a.sync.run(false),false);assert.equal(a.calls.length,0);
  assert.equal(a.storage.getItem('A:false'),'{');
  a.put([base]);assert.equal(await a.sync.run(false),false);
  assert.equal(a.calls.length,1);assert.deepEqual(a.get(),[base]);
});
test('保存先の参拝先と動物がカタログと一致する',()=>{
  const sql=fs.readFileSync(path.join(__dirname,'../hatsumode/setup.sql'),'utf8');
  for (const value of [...h.byId.keys(),...h.animals]) assert.ok(sql.includes("'"+value+"'"));
});

test('通信失敗の確定前に online の未送信分同期が重なったら、最新の未送信分だけを一度再送する',async()=>{
  let fail;
  const a=device(({p_entries})=>a.calls.length===1 ? new Promise((_,reject)=>fail=reject) : p_entries);
  const saved={...base,year:2026,synced:true};
  a.put([base,saved]);
  const first=a.sync.run(false);
  assert.equal(a.sync.run(false,true),first);
  a.put([other,base,saved]);
  assert.equal(a.calls.length,1);
  fail(Error('offline'));
  assert.equal(await first,true);
  assert.deepEqual(a.calls.map(c=>c.p_entries),[[base],[other,base]]);
  assert.deepEqual(a.get(),[{...other,synced:true},{...base,synced:true},saved]);
});
test('復帰通知が連続して再送中にも届いても、失敗時の再送は一度で止める',async()=>{
  const failures=[];
  const a=device(()=>new Promise((_,reject)=>failures.push(reject)));
  a.put([base]);
  const first=a.sync.run(false);
  a.sync.run(false,true); a.sync.run(false,true);
  failures[0](Error('offline'));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(a.calls.length,2);
  assert.equal(a.sync.run(false,true),first);
  failures[1](Error('offline'));
  assert.equal(await first,false);
  assert.equal(a.calls.length,2);
  assert.deepEqual(a.get(),[base]);
});
test('復帰通知の後に元の通信が成功したら再送しない',async()=>{
  let done;
  const a=device(()=>new Promise(resolve=>done=resolve));
  a.put([base]);
  const first=a.sync.run(false);
  a.sync.run(false,true);
  done([base]);
  assert.equal(await first,true);
  assert.equal(a.calls.length,1);
  assert.deepEqual(a.get(),[{...base,synced:true}]);
});
test('復帰通知の後にアカウントを切り替えたり削除した場合は元の絵馬を再送しない',async()=>{
  for (const change of [a=>a.owner.user='B',a=>a.owner.user=null,a=>a.sync.cancel(),a=>a.put([])]) {
    let fail;
    const a=device(()=>new Promise((_,reject)=>fail=reject));
    a.put([base]);
    const first=a.sync.run(false);
    a.sync.run(false,true);
    change(a);
    fail(Error('offline'));
    assert.equal(await first,false);
    assert.equal(a.calls.length,1);
  }
});
