// 動物の絵と再生。移動先、しぐさを選ぶ条件、場面の切り替えは index.html で決める。
window.createAnimalAnimations = function () {
  'use strict';
  // 日本にだけいる7匹：ホンドタヌキ、シマエナガ、ニホンモモンガ、ヤマネ、ニホンノウサギ、ヤンバルクイナ、イリオモテヤマネコ
  // （並びは絵の行の順。あとから足す動物は、いちばん下に足す）
  const ANIMALS = ['tanuki', 'shimaenaga', 'momonga', 'yamane', 'usagi', 'yanbaru', 'iriomote'];
  const DIRS = { front: 0, left: 1, right: 2, back: 3 };
  const SHEETS = {
    base: { url: 'animals_v2.webp', cw: 126, ch: 157, sw: 504, sh: 1099 },   // _v2：7匹にしたときの絵。前の版が使う5匹の絵（animals.webp など）は、そのまま残す
    mv:   { url: 'moves_v2.webp',   cw: 134, ch: 160, sw: 2546, sh: 1120 },
    cm:   { url: 'coffee_moves_v2.webp', cw: 134, ch: 160, sw: 2680, sh: 1120 },   // 談話室での過ごし方
    rm:   { url: 'room_moves_v2.webp', cw: 160, ch: 160, sw: 7680, sh: 1120 },     // 自分の部屋での過ごし方（12種類×4コマ）
  };
  // moves.webp の列：歩き0-3、眠り4-7、うれしい8、手をふる9、しょんぼり10、むっ11、ぼんやり12-15、まばたき16-18
  const MV = { walk: [0, 1, 2, 3], sleep: [4, 5, 6, 7], happy: 8, wave: 9, sad: 10, pout: 11, idle: [12, 13, 14, 15], blink: [16, 17, 18] };
  // ぼんやりしているときの動き（耳がぴくっ、ときどき、ゆっくりまばたき）
  const IDLE_LOOP = [12, 12, 13, 12, 12, 12, 14, 12, 16, 17, 18, 17, 16, 12, 12, 15];
  // coffee_moves.webp：モードごとに4コマ（作業0-3、休憩4-7、ごはん8-11、ぼーっと12-15、読書16-19）
  const CM = {
    work:  { base: 0,  loop: [0, 1, 0, 3, 0, 1, 0, 2], ms: 380 },          // ペンでかりかり
    break: { base: 4,  loop: [0, 0, 1, 2, 2, 1, 0, 3, 0], ms: 520 },       // お茶をひとくち、ほっ
    meal:  { base: 8,  loop: [0, 1, 0, 1, 2, 0, 3, 0], ms: 420 },          // もぐもぐ
    gaze:  { base: 12, loop: [0, 0, 0, 1, 2, 2, 2, 1, 0, 3], ms: 650 },    // ぼけーっと、うとっ
    read:  { base: 16, loop: [0, 0, 0, 1, 0, 0, 0, 2, 3], ms: 560 },       // ページをめくる
  };
  const coffeeCols = m => m.loop.map(c => m.base + c);

  // ===== 部屋での過ごし方（room_moves.webp：12種類×4コマ） =====
  // 耳が片方しか見えないコマは、絵に入れていない。その動物では、そのコマを使わない
  const RM_NO = { window: { momonga: [1, 3], yamane: [1, 3] }, snack: { momonga: [1, 2], yamane: [1, 2] },
                  dance: { tanuki: [1, 2], momonga: [1, 2], yamane: [1, 2] }, doze: { momonga: [1, 2], yamane: [1, 2] } };
  const RM = {
    window:    { m: 0,  seq: [0, 0, 1, 0, 0, 3, 0, 2, 2, 0], ms: 650 },  // 窓の外をながめる
    stretch:   { m: 1,  seq: [0, 1, 2, 2, 2, 1, 0], ms: 420 },          // のびー
    snack:     { m: 2,  seq: [0, 1, 2, 1, 2, 3, 3, 3, 0], ms: 480 },    // おやつ箱をのぞく
    sleeproll: { m: 3,  seq: [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 1, 1, 1, 1], ms: 900 },   // その場で寝返り
    roll:      { m: 4,  seq: [0, 1, 2, 3, 0, 1], ms: 260 },              // ころころ
    melt:      { m: 5,  seq: [0, 1, 2, 3], ms: 550 },                    // とろける（眠りに落ちる）
    guitar:    { m: 6,  seq: [0, 1, 2, 1, 0, 3, 2, 1], ms: 380 },        // ウクレレ
    groom:     { m: 7,  seq: [0, 1, 2, 1, 2, 3, 0], ms: 400 },           // 顔を洗う
    doze:      { m: 8,  seq: [0, 1, 1, 2, 2, 0, 1, 2, 2], ms: 600 },     // うとうと
    doodle:    { m: 9,  seq: [0, 1, 2, 1, 2, 3, 3], ms: 450 },           // らくがき
    dance:     { m: 10, seq: [0, 1, 2, 3], ms: 320 },                    // ゆらゆらダンス
    cushion:   { m: 11, seq: [0, 1, 2, 2, 1, 3, 0], ms: 450 },           // クッションをぎゅっ
  };
  // その動物で使えるコマだけにした並び（使えるポーズが2つ未満なら、その動きはしない）
  function roomCols(name, animal) {
    const d = RM[name], no = (RM_NO[name] || {})[animal] || [];
    const seq = d.seq.filter(c => !no.includes(c));
    return new Set(seq).size >= 2 ? seq.map(c => d.m * 4 + c) : null;
  }

  // 読み込み中は要素ごとに最後の1コマだけを待つ。停止・別のコマで取り消せる。
  const pending = new Map();
  const images = new Map();
  const ready = new Set();
  function preload(key, sheet, onReady) {
    if (images.has(key)) return;
    const img = new Image();
    images.set(key, img);
    img.src = sheet.url;
    const decoded = img.decode ? img.decode() : new Promise((ok, ng) => { img.onload = ok; img.onerror = ng; });
    decoded.then(() => {
      ready.add(key);
      SHEETS[key] = sheet;
      for (const [el, p] of pending) {
        if (p.sheet === key) frame(el, p.animal, key, p.col);
      }
      if (onReady) onReady();
    }, () => {
      images.delete(key);
      for (const [el, p] of pending) if (p.sheet === key) pending.delete(el);
    });
  }
  for (const [key, sheet] of Object.entries(SHEETS)) preload(key, sheet);
  const hasSheet = key => !!SHEETS[key];

  // 展開した絵を、見えないところでずっと使っておく（Safariが絵を手放して、また読み直さないように）
  const keep = document.createElement('div');
  keep.setAttribute('aria-hidden', 'true');
  keep.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1;background-repeat:no-repeat;background-size:1px 1px;'
    + 'background-image:' + Object.values(SHEETS).map(S => `url(${S.url})`).join(',');
  document.body.appendChild(keep);
  function frame(el, animal, sheet, col) {
    pending.delete(el);
    const S = SHEETS[sheet];
    if (!S) return;
    if (el.dataset.sheet !== sheet) {
      if (el.dataset.sheet && !ready.has(sheet)) {
        if (images.has(sheet)) pending.set(el, { animal, sheet, col });
        return;
      }
      el.dataset.sheet = sheet;
      el.style.backgroundImage = `url(${S.url})`;
      el.style.setProperty('--cw', S.cw + 'px'); el.style.setProperty('--ch', S.ch + 'px');
      el.style.setProperty('--sw', S.sw + 'px'); el.style.setProperty('--sh', S.sh + 'px');
    }
    el.style.setProperty('--r', Math.max(0, ANIMALS.indexOf(animal)));
    el.style.setProperty('--c', col);
  }
  function setSprite(el, animal, dir) { frame(el, animal, 'base', DIRS[dir] || 0); }

  // 1つの表示要素につき、再生は1つ。動物の変更は次のコマから反映する。
  const timers = new WeakMap();
  function stop(el) {
    clearInterval(timers.get(el));
    timers.delete(el);
    pending.delete(el);
  }
  function play(el, animal, cols, ms, loop, done, sheet = 'mv') {
    stop(el);
    let i = 0;
    frame(el, animal(), sheet, cols[i]);
    timers.set(el, setInterval(() => {
      if (++i >= cols.length) {
        if (!loop) { stop(el); if (done) done(); return; }
        i = 0;
      }
      frame(el, animal(), sheet, cols[i]);
    }, ms));
  }

  let hugFrameTimer = null;
  function stopHug() { clearInterval(hugFrameTimer); hugFrameTimer = null; }
  function playHug(hm, hy, myAnimal, otherAnimal, star, duration) {
    hm.style.setProperty('--r', Math.max(0, ANIMALS.indexOf(myAnimal)));
    hy.style.setProperty('--r', Math.max(0, ANIMALS.indexOf(otherAnimal)));
    // コマ送り：近づく → 手を伸ばす → ぎゅっ（目を^^に）とふわっを交互 → 手を伸ばしたまま離れる
    const t0 = performance.now();
    stopHug();
    const draw = () => {
      const t = (performance.now() - t0) / duration;
      let c = 0;
      if (t >= 0.18 && t < 0.3) c = 1;
      else if (t >= 0.3 && t < 0.82) c = Math.floor((t - 0.3) * duration / 380) % 2 === 0 ? 3 : 2;
      else if (t >= 0.82 && t < 0.9) c = 1;
      hm.style.setProperty('--c', c); hy.style.setProperty('--c', c);
      if (star) star.style.setProperty('--f', c >= 2 ? 4 : t > 0.9 ? 3 : 0);   // ぎゅっとされて ^ ^ → うれしい
      if (t >= 1) stopHug();
    };
    draw();
    hugFrameTimer = setInterval(draw, 40);
  }

  return { ANIMALS, MV, IDLE_LOOP, CM, RM, coffeeCols, roomCols, frame, setSprite,
    play, stop, playHug, stopHug, preload, hasSheet };
};
