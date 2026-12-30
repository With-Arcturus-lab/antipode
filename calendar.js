// 端末の現地日付で季節とお祝いを、同じ瞬間の世界共通の経過時間で月齢を決める。
// at に日時と半球を渡せば、画面や端末の時計を操作せずに確認できる。
window.AntipodeCalendar = (() => {
  'use strict';
  function isSouth(tz) {
    return /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea|Efate|Tahiti|Rarotonga|Port_Moresby)|^America\/(Sao_Paulo|Argentina|Buenos_Aires|Santiago|Punta_Arenas|Montevideo|Asuncion|Lima|La_Paz|Campo_Grande|Cuiaba|Porto_Velho|Recife|Bahia|Fortaleza|Belem|Maceio|Araguaina|Rio_Branco|Noronha|Manaus)|^Africa\/(Johannesburg|Maputo|Harare|Lusaka|Windhoek|Gaborone|Maseru|Mbabane|Blantyre|Lubumbashi|Luanda|Dar_es_Salaam|Kigali|Bujumbura)|^Indian\/(Mauritius|Reunion|Antananarivo|Mayotte|Comoro)/.test(tz);
  }

  // 従来の表示確認用URL。debug=1 のときだけ有効。event=none は飾りもしぐさもなし。
  function options(search) {
    let south = false;
    try { south = isSouth(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (_) {}
    const result = { south };
    const q = new URLSearchParams(search);
    if (q.get('debug') !== '1') return result;
    const season = q.get('season'), event = q.get('event'), moon = q.get('moon');
    if (/^(spring|summer|autumn|winter)$/.test(season)) result.season = season;
    if (event !== null) {
      result.event = /^(new_year|shogatsu|lunar_new_year|valentine|eid_al_fitr|halloween|holiday)$/.test(event) ? event : null;
    }
    if (/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(moon) && Number(moon) <= 1) result.moon = Number(moon);
    return result;
  }

  function seasonOf(month, south) {
    const m = (month - 1 + (south ? 6 : 0)) % 12;
    return m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter';
  }

  // 旧正月とイードはブラウザの暦で求める。暦がない環境では固定日の行事だけを使う。
  const formats = new Map();
  function calDay(cal, t) {   // その日が、その暦で何月何日か。暦が使えないブラウザでは null
    try {
      if (!formats.has(cal)) {
        const f = new Intl.DateTimeFormat('en-u-ca-' + cal, { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
        formats.set(cal, f.resolvedOptions().calendar === cal ? f : null);
      }
      const f = formats.get(cal);
      if (!f) return null;
      const o = {}; for (const p of f.formatToParts(new Date(t))) o[p.type] = p.value;
      return [Number(o.month), Number(o.day)];
    } catch (_) { return null; }
  }
  const isShogatsu = (m, d) => m === 1 && d <= 3;
  function decoration(y, m, d, south) {
    const today = Date.UTC(y, m - 1, d, 12), DAY = 86400000;
    const near = (cal, mm, dd, before, after) => {   // 今日が、その暦の mm月dd日の before日前〜after日後に入るか
      for (let k = -before; k <= after; k++) { const c = calDay(cal, today - k * DAY); if (c && c[0] === mm && c[1] === dd) return true; }
      return false;
    };
    if (near('islamic-umalqura', 10, 1, 0, 3)) return 'eid_al_fitr';   // イード：シャウワール月1日から4日間
    if (near('chinese', 1, 1, 1, 3)) return 'lunar_new_year';           // 旧正月：1月1日の前日から5日間
    if (isShogatsu(m, d) && !south) return 'shogatsu';   // 1/1〜1/3：お正月（鏡もち・しめ飾り。雪の絵なので北半球だけ）
    if ((m === 12 && d === 31) || isShogatsu(m, d)) return 'new_year';   // 12/31：年越し（南半球は1/3まで）
    if (m === 2 && d >= 10 && d <= 14) return 'valentine';      // 2/10〜2/14
    if (m === 10 && d >= 25) return 'halloween';                // 10/25〜10/31
    if (m === 12 && d >= 18 && d <= 25) return 'holiday';       // 12/18〜12/25
    return null;
  }

  function moonAt(time, { south = false, moon } = {}) {
    const days = time / 86400000 + 2440587.5 - 2451550.259;   // 2000年1月6日の新月からの日数
    const phase = moon === undefined ? ((days / 29.530588853) % 1 + 1) % 1 : moon % 1;
    // 同じ月齢でも南半球では光る側が逆。0＝新月、0.25＝上弦、0.5＝満月、0.75＝下弦。
    const direction = south ? 1 - phase : phase;
    const cosine = Math.cos(2 * Math.PI * direction);
    return { phase, direction, cosine, lit: (1 - cosine) / 2 };
  }

  function at(date, overrides = {}) {
    const { south = false, event } = overrides;
    const m = date.getMonth() + 1, d = date.getDate(), hour = date.getHours();
    // 南半球では年越しの飾りのまま、お正月のしぐさを両半球で使う。
    const newYear = event === undefined ? isShogatsu(m, d) : event === 'shogatsu';
    return {
      south,
      season: overrides.season || seasonOf(m, south),
      timeOfDay: hour < 6 || hour >= 18 ? 'night' : hour < 12 ? 'morning' : 'afternoon',
      decoration: event === undefined ? decoration(date.getFullYear(), m, d, south) : event,
      activity: newYear ? 'shogatsu' : null,
      moon: moonAt(date.getTime(), overrides),
    };
  }

  return { at, options, isSouth };
})();
