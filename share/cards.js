// 共有先は公開済み素材の固定ページ。現在のURL・ユーザー情報や取得日を引き継がない。
window.AntipodeCards = (() => {
  const years = [2027];
  const base = window.ANTIPODE_ENV?.name === 'test'
    ? 'https://with-arcturus-lab.github.io/antipode-test/'
    : 'https://with-arcturus-lab.github.io/antipode/';
  function stamp(path) {
    const match = /^(?:travel\/)?stamps\/([a-z0-9_-]+)\.(?:png|webp)$/i.exec(path);
    return match ? 'stamp/' + match[1] : null;
  }
  function ema({year, animal}) {
    // 全参拝先で同じカード。翌年の画像が未作成なら年と干支のない冬景色を使う。
    return years.includes(year) && window.Hatsumode.animals.includes(animal)
      ? 'ema/' + year + '-' + animal : 'ema/winter';
  }
  const link = key => key ? base + 'share/' + key + '.html' : base;
  const intent = (text, key) => 'https://x.com/intent/tweet?text=' +
    encodeURIComponent(text) + '&url=' + encodeURIComponent(link(key));
  // PNGを直接共有できる端末でも、Xの投稿画面を先に案内する。
  function deviceShare(blob, filename, text) {
    try {
      if (!navigator.share || !navigator.canShare || !window.File) return null;
      const files = [new File([blob], filename, {type:'image/png'})];
      const data = { files, text };
      if (!navigator.canShare({files}) || !navigator.canShare(data)) return null;
      return () => navigator.share(data);
    } catch { return null; }
  }
  function preview(key, alt, label = '画像を拡大（新しいタブ）') {
    const image = document.createElement('img');
    image.className = 'share-card';
    image.alt = alt;
    const zoom = document.createElement('a');
    zoom.className = 'card-zoom';
    zoom.target = '_blank';
    zoom.rel = 'noopener noreferrer';
    zoom.title = label;
    zoom.setAttribute('aria-label', alt + ' · ' + label);
    image.addEventListener('error', () => zoom.remove());
    image.src = 'share/' + key + '.jpg';
    zoom.href = image.src;
    zoom.append(image);
    return zoom;
  }
  return { years, base, stamp, ema, link, intent, deviceShare, preview };
})();
