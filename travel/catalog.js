// 紹介用データは CITIES の既存IDに重ねる。場所名、時刻、位置、取得記録は複製しない。
window.TravelCatalog = (() => {
  const fields = ['teaser', 'postcard', 'discovery', 'illustrationAlt', 'stampAlt', 'credit'];
  const text = value => typeof value === 'string' && value.trim().length > 0;
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  function sourceUrl(value) {
    try { return text(value) && new URL(value).protocol === 'https:'; }
    catch { return false; }
  }

  // 一件の誤記でほかの旅先を止めない。点検用スクリプトは同じ判定で理由を表示する。
  function build(places, entries, translations) {
    const byId = new Map(places.map(place => [place.id, place]));
    const cards = new Map(), errors = [];
    if (!Array.isArray(entries) || !record(translations)) {
      return { cards, pending: new Set(), errors: ['旅先一覧または翻訳の形式が違います'] };
    }
    // 一覧にない地点と明示的な非掲載だけを準備中にする。原稿の不備や通信失敗とは区別する。
    const pending = new Set(byId.keys());
    const seen = new Set();
    for (const item of entries) {
      const id = item?.id;
      if (!byId.has(id)) { errors.push('未登録の場所ID ' + id); continue; }
      pending.delete(id);
      if (seen.has(id)) { errors.push('場所IDが重複 ' + id); cards.delete(id); continue; }
      seen.add(id);
      if (item.ready === false) { pending.add(id); continue; }
      const copy = translations[id];
      const missing = fields.filter(key => !text(copy?.[key]));
      if (item.ready !== true) missing.push('ready');
      if (!text(item.illustration) || !/^illustrations\/[a-z0-9_-]+\.(png|webp)$/i.test(item.illustration)) missing.push('illustration');
      if (!text(item.stamp) || !/^stamps\/[a-z0-9_-]+\.(png|webp)$/i.test(item.stamp)) missing.push('stamp');
      const sources = record(item.sources) ? Object.entries(item.sources) : [];
      if (!sources.length || !record(copy?.links) ||
          sources.some(([key, url]) => !sourceUrl(url) || !text(copy.links[key])) ||
          Object.keys(copy.links).length !== sources.length) missing.push('sources / links');
      if (missing.length) { errors.push(id + ' を確認 ' + missing.join(', ')); continue; }
      cards.set(id, {
        place: byId.get(id), copy,
        illustration: 'travel/' + item.illustration, stamp: 'travel/' + item.stamp,
        links: sources.map(([key, url]) => ({url, label: copy.links[key]}))
      });
    }
    for (const id of Object.keys(translations)) if (!seen.has(id)) errors.push('一覧にない翻訳 ' + id);
    return {cards, pending, errors};
  }

  // ローカル暦の日数。端末の夏時間に左右されず、同じ日の途中で候補が増えても今日の一枚を守る。
  function pick(cards, date, storage) {
    if (!cards.size) return null;
    const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
    const key = 'antipode-travel-pick';
    try {
      const saved = JSON.parse(storage?.getItem(key));
      if (saved?.day === day && cards.has(saved.id)) return cards.get(saved.id);
    } catch {}
    const index = ((day % cards.size) + cards.size) % cards.size;
    const selected = Array.from(cards.values())[index];
    try { storage?.setItem(key, JSON.stringify({day, id: selected.place.id})); } catch {}
    return selected;
  }

  async function load(places, lang) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    async function read(file) {
      const result = await fetch('travel/' + file, {cache:'no-cache', signal:controller.signal});
      if (!result.ok) throw new Error(file + ' ' + result.status);
      return result.json();
    }
    try {
      const [entries, translations] = await Promise.all([read('places.json'), read('locales/' + lang + '.json')]);
      const result = build(places, entries, translations);
      if (result.errors.length) console.warn('旅先データ', result.errors);
      return result;
    } catch (error) {
      console.warn('旅先データを読み込めないため場所一覧を開きます', error);
      return {cards: new Map(), pending: new Set()};
    } finally { clearTimeout(timeout); }
  }
  return {build, load, pick};
})();
