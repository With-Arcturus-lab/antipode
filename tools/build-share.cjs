// リポジトリ直下で node tools/build-share.cjs。詳細は share/README.md。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require('playwright-core');
const { strict: assert } = require('node:assert');
const read = name => fs.readFileSync(name,'utf8');
const env = read('config.js').match(/name:\s*['"](test|production|prod)['"]/);
assert(env, '環境を確認してください');
const window = { ANTIPODE_ENV:{name:env[1]} };
for (const file of ['share/cards.js','hatsumode/catalog.js']) vm.runInNewContext(read(file),{window});
const { Hatsumode:h, AntipodeCards:cards } = window;
const copy = require('../travel/locales/ja.json');
const cities = JSON.parse(read('index.html').match(/const CITIES = (\[.*?\]);/s)[1]);
const jobs = [];
for (const row of require('../travel/places.json').filter(x => x.ready)) {
  const city = cities.find(c => c.cc+'-'+c.n === row.id);
  jobs.push({key:cards.stamp(row.stamp),name:city.n,category:'旅の切手',
    src:'travel/'+row.stamp, alt:copy[row.id].stampAlt});
}
const name = '星空の初詣';
jobs.push({key:cards.ema({}), name, category:'新年の祈り', alt:'星空の初詣の雪景色'});
for (const year of cards.years) for (const animal of h.animals) {
  const entry = {year,animal};
  jobs.push({key:cards.ema(entry),name,category:year+'年',entry,alt:year+'年、星空の初詣の記念絵馬'});
}
assert(jobs.every(j => j.key) && new Set(jobs.map(j => j.key)).size === jobs.length);
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function html({key,name,category,alt,src}) {
  const url = cards.link(key), img = url.replace(/\.html$/,'.jpg');
  const title = escape(name+(src ? 'の旅の切手' : '')+'｜Antipode');
  const description = src ? '行きたい街の方角を向いて、旅の切手を集めよう。' : 'Antipodeのアプリ内の記念品です。各神社・お寺の公式企画や授与品ではありません。';
  return `<!doctype html>
<html lang="ja"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}</title>
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Antipode">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${img}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="600">
<meta property="og:image:alt" content="${escape(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${img}">
<meta name="twitter:image:alt" content="${escape(alt)}">
<link rel="stylesheet" href="../card.css">
</head>
<body><main>
<img src="${img}" width="1200" height="600" alt="${escape(alt)}">
<h1>${escape(name)}${src ? 'の旅の切手' : ''}</h1>
<p>${description}</p>
<a href="${cards.base}" rel="noreferrer">Antipodeを開く${env[1]==='test'?'（テスト版）':''}</a>
</main></body></html>\n`;
}

// 実際の絵馬描画と配信用の切手を利用する。ブラウザは外部へ接続しない。
async function render({name,category,src,entry}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200; canvas.height = 600;
  const ctx = canvas.getContext('2d');
  const bg = ctx.createRadialGradient(885,247,45,675,355,720);
  bg.addColorStop(0,'#385577'); bg.addColorStop(.55,'#192f51'); bg.addColorStop(1,'#0c1831');
  ctx.fillStyle = bg; ctx.fillRect(0,0,1200,600);
  function star(x,y,r) {
    ctx.fillStyle = '#ffe3a6';
    ctx.fillRect(x-2,y-r,4,r*2); ctx.fillRect(x-r,y-2,r*2,4);
    if (r>8) ctx.fillRect(x-5,y-5,10,10);
  }
  for(let i=1;i<=160;i++){
    const x = (i*443)%1192+4, y = (i*i*31+i*107)%592+4;
    if(x>42 && x<650 && y>90 && y<525) continue;
    ctx.fillStyle = i%3 ? '#aacbef99' : '#ffedc8';
    ctx.fillRect(x,y,i%4+1,i%4+1);
  }
  for(const [x,y,r] of [[66,73,10],[581,61,7],[138,538,6],[570,526,9],[1155,566,9],[1104,46,8]]) star(x,y,r);
  ctx.textAlign='center';
  const mid=336;
  ctx.fillStyle='#ffda94'; ctx.font='bold 38px "Hiragino Mincho ProN",serif';
  ctx.fillText(category,mid,181);
  ctx.fillStyle='#fff2d8'; ctx.font='bold 80px "Hiragino Mincho ProN",serif';
  ctx.fillText(name,mid,301,565);
  if(!src){
    ctx.save();
    ctx.textAlign='left';
    ctx.font='17px "Hiragino Sans",sans-serif';
    ctx.fillStyle='#bac8da';
    ctx.fillText('アンチポードで、行きたい場所の方角を向いた記念バッジです（非公式）',48,571,557);
    ctx.restore();
  }
  ctx.fillStyle='#d0ab71'; ctx.fillRect(mid-174,355,145,2);ctx.fillRect(mid+29,355,145,2);
  star(mid,356,12);
  ctx.font='bold 51px Georgia,serif';ctx.fillStyle='#fff0ce';ctx.fillText('Antipode',mid,438);
  ctx.font='italic 25px Georgia,serif';ctx.fillStyle='#d1c6b4';ctx.fillText('Illustrated with AI',mid,482);
  const art = window.HatsumodeArt;
  if(src){
    const image = new Image(); image.src = src; await image.decode();
    ctx.drawImage(image,652,44,512,512);
  }else if(entry){
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(await art.ema(entry,{card:true}),626,19,562,562);
  }else{
    ctx.save();ctx.beginPath();ctx.arc(902,300,245,0,Math.PI*2);ctx.clip();
    ctx.drawImage(await art.load('approach'),0,534,941,941,657,55,490,490);ctx.restore();
    ctx.strokeStyle='#e1c48a'; ctx.lineWidth=4;ctx.stroke();
  }
  return canvas.toDataURL('image/jpeg',.92).split(',')[1];
}
async function build() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage();
    await page.route('**/*',route=>{
      const url = new URL(route.request().url());
      if(url.origin !== 'http://localhost')return route.abort();
      if(url.pathname === '/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Antipode</title>'});
      if(!/^\/(travel\/stamps|hatsumode)\/[a-z0-9_-]+\.(png|webp)$/i.test(url.pathname))return route.abort();
      return route.fulfill({path:path.resolve('.'+url.pathname)});
    });
    await page.goto('http://localhost/');
    for (const file of ['hatsumode/catalog.js','hatsumode/art.js']) await page.addScriptTag({path:file});
    let count=0;
    for (const j of jobs) {
      if (process.argv[2] && !j.key.includes(process.argv[2])) continue;
      const file = 'share/'+j.key;
      fs.mkdirSync(path.dirname(file),{recursive:true});
      const image = await page.evaluate(render,j);
      fs.writeFileSync(file+'.jpg',Buffer.from(image,'base64'));
      fs.writeFileSync(file+'.html',html(j));
      count++;
    }
    console.log(count+' cards');
  } finally { await browser.close(); }
}
build().catch(e=>{console.error(e);process.exitCode=1;});
