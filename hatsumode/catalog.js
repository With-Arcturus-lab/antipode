// 旅のスタンプとは独立した、初詣の参拝先。保存に使う id は改名時にも維持する。
window.Hatsumode = (() => {
  'use strict';
  const places = [
    { id: 'hokkaido', name: '北海道神宮', area: '北海道', lat: 43.054333, lon: 141.30750, tile: 0,
      about: '札幌の円山に広がる森の中。雪をかぶった木々の向こうに、社殿の明かりを思い浮かべて。' },
    { id: 'takekoma', name: '竹駒神社', area: '宮城県', lat: 38.10500, lon: 140.862333, tile: 1,
      about: '岩沼のまちに鎮まるお稲荷さん。絵馬では白いきつねが一対、参道で迎えてくれます。' },
    { id: 'narita', name: '成田山新勝寺', area: '千葉県', lat: 35.7860528, lon: 140.3182750, tile: 2,
      about: '成田山の境内でひときわ目を引く、色鮮やかな三重塔。軒の重なりを見上げてみよう。' },
    { id: 'meiji', name: '明治神宮', area: '東京都', lat: 35.67611, lon: 139.69917, tile: 3,
      about: '都心に広がる深い杜。大きな木の鳥居をくぐると、足もとで玉砂利が鳴ります。' },
    { id: 'senso', name: '浅草寺', area: '東京都', lat: 35.71472, lon: 139.796750, tile: 4,
      about: '浅草のまちから雷門へ。大きな赤い提灯の下を抜け、仲見世の先の本堂に思いを寄せて。' },
    { id: 'kawasaki', name: '川崎大師', area: '神奈川県', lat: 35.534722, lon: 139.729444, tile: 5,
      about: '川崎大師の仲見世を彩るだるまたち。絵馬の両端にも、ふたつ並んでいます。' },
    { id: 'atsuta', name: '熱田神宮', area: '愛知県', lat: 35.127361, lon: 136.908667, tile: 6,
      about: '名古屋の熱田の杜。大きく枝を広げた楠の下で、ひと息つくところを想像してみよう。' },
    { id: 'ise', name: '伊勢神宮', area: '三重県', lat: 34.4550000, lon: 136.7251750, tile: 7,
      about: '五十鈴川にかかる宇治橋を渡り、内宮へ。絵馬には、橋の向こうに昇る朝日を描きました。' },
    { id: 'fushimi', name: '伏見稲荷大社', area: '京都府', lat: 34.96694, lon: 135.77306, tile: 8,
      about: '稲荷山へと続く千本鳥居。朱色のトンネルを、ゆっくり一歩ずつ。' },
    { id: 'sumiyoshi', name: '住吉大社', area: '大阪府', lat: 34.612389, lon: 135.493778, tile: 9,
      about: '水面に弧を描く朱色の反橋。橋の上から、新しい年を眺めてみよう。' },
    { id: 'izumo', name: '出雲大社', area: '島根県', lat: 35.401944, lon: 132.685444, tile: 10,
      about: '神楽殿の軒先いっぱいにかかる大しめ縄。太くより合わされた藁に、今年のご縁を重ねて。' },
    { id: 'itsukushima', name: '厳島神社', area: '広島県', lat: 34.2960222, lon: 132.3198944, tile: 11,
      about: '宮島の海に立つ朱の大鳥居。潮が満ちると、海の上に浮かんでいるように見えます。' },
    { id: 'dazaifu', name: '太宰府天満宮', area: '福岡県', lat: 33.521528, lon: 130.534861, tile: 12,
      about: '梅の花が彩る太宰府。ひと足早く、絵馬の中に春の便りが届きました。' },
    { id: 'naminoue', name: '波上宮', area: '沖縄県', lat: 26.2206361, lon: 127.6713528, tile: 13,
      about: '那覇の海を望む崖の上。青い波と赤瓦の屋根が、南の島の新年を彩ります。' }
  ];
  const animals = ['tanuki', 'shimaenaga', 'momonga', 'yamane', 'usagi', 'yanbaru', 'iriomote'];
  const zodiac = year => (year - 4) % 12;
  const tokyo = new Intl.DateTimeFormat('en-US', {
    timeZone:'Asia/Tokyo', year:'numeric', month:'numeric', day:'numeric'
  });
  function tokyoDate(date) {
    const parts = {};
    for (const {type,value} of tokyo.formatToParts(date)) {
      if (type !== 'literal') parts[type] = Number(value);
    }
    return parts;
  }
  const inSeason = ({month,day}) => month === 1 && day <= 15;
  const available = date => inSeason(tokyoDate(date));
  const today = preview => preview ? new Date('2027-01-01T12:00:00+09:00') : new Date();
  const label = entry => entry.year + '年1月' + entry.day + '日';
  const byId = new Map(places.map(p => [p.id, p]));

  function valid(r) {
    return r && byId.has(r.id) && animals.includes(r.animal) &&
      Number.isInteger(r.year) && r.year >= 2000 && r.year <= 9999 &&
      Number.isInteger(r.day) && r.day >= 1 && r.day <= 15;
  }
  function read(storage, name) {
    const records = JSON.parse(storage.getItem(name) || '[]');
    if (!Array.isArray(records)) throw new Error('絵馬の記録を読み込めません');
    return records.filter(valid);
  }
  function receive(storage, name, date, id, animal) {
    const visit = tokyoDate(date);
    if (!inSeason(visit) || !byId.has(id) || !animals.includes(animal)) return null;
    const { year, day } = visit;
    const rows = read(storage, name);
    const prev = rows.find(r => r.year === year && r.id === id);
    if (prev) return { entry: prev, repeat: true };
    const entry = { year, day, id, animal };
    storage.setItem(name, JSON.stringify([entry, ...rows]));
    return { entry, repeat: false };
  }
  function post(entry) {
    return '🎍 ' + entry.year + '年、星空の初詣。\n今年は' + byId.get(entry.id).name +
      'の方を向いて、新しい一年の幸せを祈りました。\n\n#Antipode #星空の初詣\nhttps://with-arcturus-lab.github.io/antipode/';
  }
  const offset = (target, heading) => (target - heading + 540) % 360 - 180;
  return { places, byId, animals, zodiac, available, today, tokyoDate, label, valid, read, receive, post, offset };
})();
