// 公開用画像も記録画面も同じ素材から作る。日付以外の個人情報は描かない。
window.HatsumodeArt = (() => {
  'use strict';
  const images = new Map();
  function load(name) {
    if (!images.has(name)) {
      const img = new Image();
      const pending = new Promise((resolve, reject) => {
        img.onload = () => resolve(img);
        img.onerror = () => { images.delete(name); reject(new Error(name)); };
      });
      images.set(name, pending);
      img.src = 'hatsumode/' + name + '.webp' + (name === 'places' ? '?v=2' : '');
    }
    return images.get(name);
  }

  // 各絵の境目が拡大時に混ざらないよう、内側を切り出す。
  function view(ctx, atlas, tile, x, y, w, h) {
    const sw = atlas.width / 2, sh = atlas.height / 7;
    ctx.drawImage(atlas, tile % 2 * sw + 2, Math.floor(tile / 2) * sh + 2, sw - 4, sh - 4, x, y, w, h);
  }
  function sprite(ctx, img, index, x, bottom, size, eto = false) {
    const cols = eto ? [16, 380, 720, 1068, 1430] : [20, 458, 884, 1298, 1748];
    const rows = eto ? [4, 365, 711, 1065] : [24, 422, 872];
    const col = index % 4, row = Math.floor(index / 4);
    const sw = cols[col + 1] - cols[col], sh = rows[row + 1] - rows[row];
    const dw = Math.round(size * sw / (eto ? 365 : 435)), dh = Math.round(dw * sh / sw);
    ctx.drawImage(img, cols[col], rows[row], sw, sh, Math.round(x - dw / 2), bottom - dh, dw, dh);
  }
  // 手前に木目を少し残す、版画風の輪郭。
  function vignette(ctx) {
    ctx.beginPath();
    const edge = [56,44,39,34,25,25,20,14,10,10,7,5,5,8,12,12,8,6,4,2,2];
    for (let i = 0; i < 112; i++) {
      const side = Math.min(i,111-i);
      const y = (edge[side] || 0) + Math.round(2 * Math.sin(i * .45) + 2 * Math.cos(i * .23));
      ctx.rect(32 + i * 8, 396 + y, 8.5, 442 - y * 1.8);
    }
    ctx.clip();
  }
  async function ema(entry, {card = false} = {}) {
    const h = window.Hatsumode, sign = h.zodiac(entry.year);
    // 絵馬は参拝先ごとの風景と日付を残し、Xのカードは共通の参道と年だけにする。
    const place = card ? null : h.byId.get(entry.id);
    const title = '謹賀新年';
    const date = card ? entry.year + '年 初詣' : h.label(entry);
    const [wood, scenes, pets, zodiac] = await Promise.all([
      load('wood'), load(card ? 'approach' : 'places'), load('prayer'), sign === 7 ? null : load('zodiac')
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 960;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', title + 'の絵馬　' + date + '　Antipode');
    // 保存と再表示で透明な縁の描画が揺れないよう、読み出し用に合成する。
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(wood, 0, 0, 960, 960);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    vignette(ctx);
    if (card) ctx.drawImage(scenes, 0, 735, 941, 475, 32, 391, 896, 452);
    else view(ctx, scenes, place.tile, 32, 391, 896, 452);
    ctx.restore();
    // 全身が見えるよう、雪面から手前の木地に少しはみ出す。
    ctx.fillStyle = 'rgba(44,31,55,.30)';
    for (const x of [380,580]) {
      ctx.beginPath(); ctx.ellipse(x, 831, 95, 12, 0, 0, Math.PI * 2); ctx.fill();
    }
    sprite(ctx, zodiac || pets, zodiac ? sign : 0, 376, 849, 224, !!zodiac);
    sprite(ctx, pets, h.animals.indexOf(entry.animal) + 1, 584, 849, 230);
    ctx.fillStyle = '#502312';
    ctx.textAlign = 'center';
    ctx.font = 'bold 70px "Hiragino Mincho ProN","Yu Mincho",serif';
    ctx.fillText(title, 480, 369, 480);
    ctx.fillStyle = '#995017';
    ctx.font = '35px serif';
    for (const side of [-1,1]) ctx.fillText('✧', 480 + side * (title.length*35+44), 355);
    ctx.fillStyle = '#502312';
    ctx.font = 'bold 36px "Hiragino Mincho ProN",serif';
    ctx.textAlign = 'left';
    ctx.fillText(date, 64, 905);
    ctx.textAlign = 'right';
    ctx.font = 'bold 46px Georgia,serif';
    ctx.fillText('Antipode ✦', 897, 905);
    return canvas;
  }
  return { load, view, sprite, ema };
})();
