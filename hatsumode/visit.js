'use strict';
// 画面を離れたらこの参拝のタイマーとセンサーを解除する。旅行の記録や通信には触れない。
window.createHatsumodeVisit = function ({ bell }) {
  const { offset, animals } = window.Hatsumode;
  const { bearing, distance } = window.AntipodeGeo;
  let sensors, session;
  function stop() {
    if (!session) return;
    clearInterval(session.timer);
    session = null;
    sensors.setActive(false, false);
  }
  function resume() {
    if (!session?.ready || session.locked) return;
    session.since = null;
    session.heading = null;
    session.manual = false;
    session.pad.setAttribute('aria-valuenow',0);
    session.pad.hidden = true;
    sensors.setActive(!document.hidden, !document.hidden, false);
  }
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pagehide', stop);

  function makeSensors() {
    return window.createAntipodeSensors({
      onHeading(h) {
        if (!session || session.locked) return;
        if (session.manual) session.since = null;
        session.heading = h;
        session.manual = false;
    session.pad.setAttribute('aria-valuenow',0);
        session.pad.hidden = true;
      },
      onManual() {
        if (!session || session.locked) return;
        session.manual = true;
        session.heading = 0;
        session.pad.hidden = false;
      },
      onTilt() {}, onLocation() {}, onStop() {}, onDenied() {}, onUnavailable() {}
    });
  }

  function start(stage, place, animal, complete, fail) {
    stop();
    const get = sel => stage.querySelector(sel);
    const pad = get('.hm-turn'), line = get('.hm-direction'), bead = get('.hm-bead');
    const pet = get('canvas'), ctx = pet.getContext('2d');
    const v = { heading:null, since:null, manual:false, locked:false, pad };
    session = v;
    sensors ||= makeSensors();
    const reject = msg => { if (session === v) { stop(); fail(msg); } };
    if (sensors.blocked) return reject('位置情報がオフです。ブラウザの設定で位置情報を許可してから、もう一度お試しください。');
    // iPhone ではタップしたその場で両方の許可を要求する。
    const compass = sensors.askCompass();
    const locationReady = sensors.beginLocation();
    const pictures = Promise.all([window.HatsumodeArt.load('prayer'), window.HatsumodeArt.load('approach')]);
    const back = new Image();
    back.onload = () => {
      if (session === v && !v.praying) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(back, 378, animals.indexOf(animal)*157, 126, 157, 12,-6,232,289);
      }
    };
    back.src = 'animals_v2.webp';

    let drag;
    function turn(value) {
      if (!v.manual || v.locked) return;
      v.heading = ((value % 360) + 360) % 360;
      pad.setAttribute('aria-valuenow', Math.round(v.heading)%360);
    }
    pad.onkeydown = e => {
      const step = { ArrowRight:1, ArrowUp:1, ArrowLeft:-1, ArrowDown:-1 }[e.key];
      if (step) { e.preventDefault(); turn(v.heading + step); }
    };
    stage.onpointerdown = e => {
      if (!v.manual || v.locked || !e.isPrimary || e.button !== 0 || e.target.closest('button')) return;
      pad.focus({preventScroll:true});
      stage.setPointerCapture(e.pointerId);
      drag = { id:e.pointerId, x:e.clientX, h:v.heading };
    };
    stage.onpointermove = e => {
      if (drag && drag.id === e.pointerId) turn(drag.h - (e.clientX-drag.x) * 240 / stage.clientWidth);
    };
    stage.onlostpointercapture = stage.onpointercancel = stage.onpointerup = () => { drag = null; };

    function point(pets) {
      if (session !== v) return;
      let last = performance.now(), elapsed = 0;
      function tick() {
        const now = performance.now();
        const dt = Math.min(150, now - last);
        last = now;
        if (document.hidden || session !== v) return;
        if (!v.locked) {
          const here = sensors.current();
          if (!here || sensors.blocked) return reject('今いる場所を確認できませんでした。位置情報の設定を確認してね。');
          if (v.heading === null) { line.textContent = 'コンパスを待っています…'; return; }
          // 現在地は0.01度単位に丸められるため、境内付近では方角を指定しない。
          const close = distance(here, place) < 1;
          const diff = close ? 0 : offset(bearing(here, place), v.heading);
          const aligned = Math.abs(diff) <= 25;
          bead.style.left = 50 + Math.max(-45,Math.min(45, diff / 2)) + '%';
          stage.classList.toggle('hm-aligned', aligned);
          const direction = diff > 0 ? '右へ →' : '← 左へ';
          const msg = close ? 'すぐ近くです。ここでお参りしましょう' :
            aligned ? 'そのまま、少し待ってね' : v.manual ? '光を真ん中に合わせてね' : 'ゆっくり ' + direction;
          if (msg !== line.textContent) line.textContent = msg;
          if (!aligned) { v.since = null; return; }
          if (v.since === null) v.since = now;
          if (now - v.since < 1000) return;
          v.locked = true;
          pad.hidden = true;
          stage.classList.add('hm-locked');
          sensors.setActive(false, false);
          line.textContent = '手を合わせて、心の中でお祈りを。';
          bell();
        } else {
          elapsed += dt;
          if (!v.praying && elapsed >= 1000) {
            v.praying = true;
            ctx.clearRect(0,0,256,256);
            window.HatsumodeArt.sprite(ctx, pets, animals.indexOf(animal)+1, 128, 256, 250);
            stage.classList.add('hm-praying');
          }
          if (elapsed >= 2000 && !v.wish) {
            v.wish = true;
            line.textContent = '今年も、あなたにとって\nやさしい一年になりますように。';
            stage.classList.add('hm-wish');
          }
          if (elapsed >= 6000) { stop(); complete(); }
        }
      }
      v.timer = setInterval(tick, 50);
    }
    compass.then(async allowed => {
      if (session !== v) return;
      if (!allowed) return reject('コンパスがオフです。ブラウザの設定で動きと方向へのアクセスを許可してね。');
      if (!await locationReady && !sensors.current()) return reject('今いる場所を確認できませんでした。位置情報を許可してね。');
      if (session !== v) return;
      const [pets] = await pictures;
      if (session !== v) return;
      v.ready = true;
      resume();
      point(pets);
    }).catch(() => reject('参道を開けませんでした。もう一度お試しください。'));
    pictures.catch(() => reject('参道の絵を読み込めませんでした。もう一度お試しください。'));
  }
  return { start, stop };
};
