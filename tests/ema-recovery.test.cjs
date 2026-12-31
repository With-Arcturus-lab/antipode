// node --test tests/ema-recovery.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { setImmediate: nextTurn } = require('node:timers/promises');
const read = file => require('node:fs').readFileSync(require('node:path').join(__dirname,'..',file),'utf8');
const html = read('index.html');
function handler(name) {
  const start = html.indexOf('  async function '+name+'(');
  assert.notEqual(start,-1);
  return html.slice(start,html.indexOf('\n  }',start)+4);
}

function fixture() {
  const data = new Map(), nodes = [], listeners = {}, calls = [];
  const localStorage = {getItem:k=>data.get(k), setItem:(k,v)=>data.set(k,v)};
  function element(tag) {
    const node = { tag,style:{},dataset:{},append(){},prepend(){},setAttribute(){},focus(){},remove(){},
      replaceChildren(){},showModal(){this.open=true},close(){this.open=false},
      classList:{contains:c=>node.className===c} };
    nodes.push(node);
    return node;
  }
  const room = element('button'), records = element('button');
  const document = { body:element('body'), createElement:element, getElementById:k=>k==='roomEma'?room:records };
  const window = {HTMLDialogElement:class{}, addEventListener:(e,f)=>{listeners[e]=f},
    HatsumodeArt:{load:async()=>({}),view(){},ema:async()=>({toBlob:f=>f({})})},
    createHatsumodeVisit:()=>({stop(){},start(stage,place,animal,done){done()}})};
  const state = { online:false, id:'A', serverId:'A', session:true };
  const noop = ()=>{};
  const env = {window,document,localStorage,URL:{createObjectURL:()=>'',revokeObjectURL:noop},
    setTimeout,clearTimeout,AbortController,console:{warn:noop},
    noAcct:false,acctReady:false,acctOffline:true,accountP:Promise.resolve(false),
    loadCred:()=>state.id && {userId:state.id}, saveCred:noop, keepNick:noop, useAccountId:noop,
    myAnimal:'tanuki',flushQueue:noop,pullRecords:noop,renderAcct:noop,pendingLink:null,pendingFamily:null,
    sb:{auth:{getSession:async()=>({data:{session:state.session}}),signInAnonymously:()=>calls.push('signup')}},
    rpc:async(name,args)=>{
      calls.push(name);
      if (!state.online) throw Error('offline');
      if (name==='ensure_account') return {user_id:state.serverId,has_secret:true,animal:'tanuki'};
      return args.p_entries;
    }};
  vm.createContext(env);
  for (const file of ['catalog','sync','event']) vm.runInContext(read('hatsumode/'+file+'.js'),env);
  vm.runInContext(handler('initAccount')+'\n'+handler('reconnectAccount'),env);
  env.hatsumode = window.mountHatsumode({owner:()=>'A',animal:()=>'tanuki',preview:true,testMode:true,
    account:()=>env.acctReady?'A':null,rpc:env.rpc,reconnectAccount:env.reconnectAccount});
  return {env,state,calls,online:listeners.online,album:records.onclick,close:env.hatsumode.close,
    rows:()=>JSON.parse(data.get('antipode-ema-preview-A')||'[]'),
    async visit(){
      room.onclick();
      nodes.find(n=>n.textContent==='お参りにいく').onclick();
      nodes.find(n=>n.className==='hm-row').onclick();
      nodes.find(n=>n.textContent==='この場所を向く').onclick();
      await nextTurn();
      return nodes.find(n=>n.textContent?.includes('同期できませんでした'));
    }};
}

test('起動時の接続失敗から復帰すると、開いたままの絵馬を再送し成功表示に変える',async()=>{
  const f=fixture(), note=await f.visit();
  assert.ok(note);
  f.state.online=true;
  f.online(); f.online();
  await nextTurn();
  assert.deepEqual(f.calls,['ensure_account','sync_ema']);
  assert.equal(f.rows()[0].synced,true);
  assert.equal(note.textContent,'アカウントに保存しました。');
});
test('online が届かないときも、履歴を開き直せば再接続して1枚だけ保存する',async()=>{
  const f=fixture(); await f.visit();
  f.album(); await nextTurn();
  assert.equal(f.rows()[0].synced,undefined);
  f.state.online=true; f.album(); await nextTurn();
  assert.deepEqual(f.calls,['ensure_account','ensure_account','sync_ema']);
  assert.equal(f.rows().length,1);
  assert.equal(f.rows()[0].synced,true);
});
test('起動後の送信失敗から復帰したら、再接続なしで受け取り画面の案内を更新する',async()=>{
  const f=fixture(); f.env.acctReady=true; f.env.acctOffline=false;
  const note=await f.visit();
  assert.ok(note);
  f.state.online=true; f.online(); await nextTurn();
  assert.equal(note.textContent,'アカウントに保存しました。');
  assert.ok(!f.calls.includes('ensure_account'));
});
test('画面を閉じた後の再送は古い受け取り画面を書き換えない',async()=>{
  const f=fixture(),note=await f.visit();
  f.close(); f.state.online=true; f.online(); await nextTurn();
  assert.equal(f.rows()[0].synced,true);
  assert.match(note.textContent,/同期できませんでした/);
});
test('認証やIDの不一致時には新規登録も未送信分の転送もしない',async()=>{
  for (const change of [{session:false},{serverId:'B'},{id:null}]) {
    const f=fixture(); await f.visit();
    Object.assign(f.state,change,{online:true});
    f.online(); await nextTurn();
    assert.ok(!f.calls.includes('signup') && !f.calls.includes('sync_ema'));
    assert.equal(f.rows()[0].synced,undefined);
  }
});
