// 画面側からは場面と鳴らす音を指定する。ユーザーごとの声は既存の識別方法を共有する。
window.createAntipodeAudio = function ({ hash, myWho }) {
  let audio = null;
  // 通常の開始と、部屋へ直行した後の初回操作で同じコンテキストを使う。
  function start() {
    if (!audio) {
      try {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        const src = audio.createBufferSource();
        src.buffer = audio.createBuffer(1, 1, 22050);
        src.connect(audio.destination);
        src.start(0);
      } catch (_) { /* Web Audio が使えなくても画面は操作できる */ }
    }
    return resume();
  }
  function wakeAudio() {
    if (audio.state !== 'running') audio.resume().catch(() => {});
  }

  // ===== BGM（自分の部屋・談話室・家族の部屋・ドアの外） =====
  // 自分の部屋：「時計の夢」マニーラ／談話室：「あたたかな灯火の傍で」蒲鉾さちこ／ドアの外：「夜明けを待つ星」のる／家族の部屋：「秋雨と共に」蒲鉾さちこ（どれも OpenTracks）。小さめの音で、ループ
  // 音源は取り出しにくいように、変換した形（.bin）で置いて、ここで元に戻して使う
  const BGM = {
    room:   { file: 'room_bgm.bin', vol: 0.24, title: '「時計の夢」マニーラ' },
    coffee: { file: 'lounge.bin',   vol: 0.16, title: '「あたたかな灯火の傍で」蒲鉾さちこ' },
    family: { file: 'family_bgm.bin', vol: 0.075, title: '「秋雨と共に」蒲鉾さちこ' },   // 元の音が大きめなので、ほかの曲と同じくらいにしぼる
    outside:{ file: 'outside_bgm.bin', vol: 0.043, title: '「夜明けを待つ星」のる' },   // 元の音が大きめなので、小さくしぼる
  };
  let bgmOn = (() => { try { return localStorage.getItem('antipode-bgm') !== 'off'; } catch (_) { return true; } })();
  let current = null;   // 読み込み中も含む、現在の再生要求
  let sceneTrack = null;   // 消音中や非表示中も覚えておく場面の曲
  function setScene(scene, hall) {
    // ハグ中は直前の曲を継続する。旅先の方角を探す間は従来どおり無音。
    if (scene !== 'hug') {
      if (scene === 'room') sceneTrack = 'room';
      else if (scene === 'coffee') sceneTrack = hall === 'family' ? 'family' : 'coffee';
      else if (['outside', 'find', 'tutor'].includes(scene)) sceneTrack = 'outside';
      else sceneTrack = null;
    }
    return bgmSync();
  }

  function bgmLoad(T) {
    if (T.loading) return T.loading;
    T.loading = fetch(T.file).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(buf => {
      const d = new Uint8Array(buf), key = new TextEncoder().encode('antipode-lounge-');
      for (let i = 0; i < d.length; i++) d[i] ^= key[i % key.length] ^ ((i * 7) & 0xFF);
      const el = new Audio(URL.createObjectURL(new Blob([d], { type: 'audio/mpeg' })));
      el.loop = true; el.preload = 'auto'; el.setAttribute('playsinline', '');
      // iPhoneは音量をプログラムで変えられないので、Web Audioを通して小さくする
      const src = audio.createMediaElementSource(el);
      T.gain = audio.createGain(); T.gain.gain.value = 0;
      src.connect(T.gain).connect(audio.destination);
      T.el = el;
    }).catch(() => { T.loading = null; });
    return T.loading;
  }
  function bgmFade(track, to, seconds) {
    const gain = track.gain.gain, now = audio.currentTime, from = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(from, now);
    gain.linearRampToValueAtTime(to, now + seconds);
  }

  function stop(track) {
    clearTimeout(track.stopTimer);
    if (!track.el) return;
    track.el.pause();
    const gain = track.gain.gain;
    gain.cancelScheduledValues(audio.currentTime);
    gain.setValueAtTime(0, audio.currentTime);
  }

  // 直前の曲だけは従来のフェードを残す。再生開始を待っている曲はすぐ止める。
  function leaveTrack(next, fade) {
    for (const track of Object.values(BGM)) {
      clearTimeout(track.stopTimer);
      if (track === next || !track.el) continue;
      if (fade && current?.track === track && current.playing && !track.el.paused) {
        bgmFade(track, 0, 0.8);
        track.stopTimer = setTimeout(() => stop(track), 850);
      } else {
        stop(track);
      }
    }
  }

  async function bgmSync() {
    if (!audio) return;
    const audible = bgmOn && bgmLevel > 0 && !document.hidden;
    const next = audible && sceneTrack ? BGM[sceneTrack] : null;
    if (current?.track === next && (!current.playing || !next.el.paused)) return;
    if (audible && !next && !current) return;
    // 音楽のない画面へは徐々に、消音・非表示のときにはすぐに止める。
    leaveTrack(next, audible);
    if (!next) { current = null; return; }

    // 同じ曲に戻った場合も、以前の読み込み・play の完了とは区別する。
    const request = { track: next, playing: false };
    current = request;
    try {
      if (!next.el) await bgmLoad(next);
      if (current !== request) return;
      if (!next.el) { current = null; return; }
      if (next.el.paused) await next.el.play();
      if (current !== request) return;
      request.playing = true;
      bgmFade(next, next.vol * bgmMul(), 2.5);
    } catch (_) {
      if (current !== request) return;
      stop(next);
      current = null;   // 端末が再生を拒否したら次の操作で再試行
    }
  }

  function resume() {
    if (!audio || document.hidden) return;
    wakeAudio();
    return bgmSync();
  }
  for (const event of ['touchend', 'click']) {
    document.addEventListener(event, resume, { passive: true, capture: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) bgmSync();
    else resume();
  });

  // 音量（0〜100。60がもとの大きさ）
  function readLevel() {
    try {
      const value = localStorage.getItem('antipode-bgm-vol');
      if (value !== null && +value >= 0 && +value <= 100) return +value;
    } catch (_) {}
    return 60;
  }
  let bgmLevel = readLevel();
  const bgmMul = () => bgmLevel / 60;
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (_) {}
  }
  function toggle() {
    bgmOn = !bgmOn;
    save('antipode-bgm', bgmOn ? 'on' : 'off');
    if (bgmOn && bgmLevel === 0) {
      bgmLevel = 60;
      save('antipode-bgm-vol', bgmLevel);
    }
    return bgmSync();
  }
  function setLevel(level) {
    if (!Number.isFinite(level) || level < 0 || level > 100) return;
    bgmLevel = level;
    save('antipode-bgm-vol', level);
    if (!bgmOn && level > 0) return toggle();
    if (!level || !current) return bgmSync();
    if (current.playing) bgmFade(current.track, current.track.vol * bgmMul(), 0.15);
  }

  // ===== 効果音 =====
  function tone(freqs, gap, peak, len) {
    if (!audio) return; wakeAudio();
    const now = audio.currentTime;
    freqs.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = now + i * gap;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.25, len / 8));
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len + 0.1);
    });
  }
  // ドレミソラの5音だけを使う
  const chime    = () => tone([659.25, 880], 0.12, 0.3, 1.2);              // ピコン：ミ→ラ
  const hugSound = () => tone([523.25, 783.99, 1046.5], 0.18, 0.18, 2.6);  // ハグ：ド・ソ・ド
  const starTick = () => tone([1567.98], 0, 0.06, 0.9);                    // 星が灯る：高いソ

  // 残響（声の余韻をつくる「部屋の響き」）
  let reverb = null;
  function getReverb() {
    if (reverb) return reverb;
    const len = audio.sampleRate * 3, ir = audio.createBuffer(2, len, audio.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    const conv = audio.createConvolver(); conv.buffer = ir;
    const wet = audio.createGain(); wet.gain.value = 0.55;
    conv.connect(wet).connect(audio.destination);
    reverb = conv;
    return reverb;
  }

  // ===== 動物ごとの鳴き声 =====
  // どの声も ド・レ・ミ・ソ・ラ の音だけを使う（2人の声が重なってもきれいに響く）
  const N = { C4: 261.63, E4: 329.63, G4: 392.0, A4: 440.0, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0,
              C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, A6: 1760.0 };

  // ===== 端末ごとの声のちがい =====
  // 高さは「ドレミソラの中で1段上げる・下げる」だけにして、だれと重なってもきれいに響くようにする
  const PENTA = [];
  [65.41, 73.42, 82.41, 98.0, 110.0].forEach(f => { for (let o = 0; o < 7; o++) PENTA.push(f * 2 ** o); });
  PENTA.sort((a, b) => a - b);
  let VV = { step: 0, sp: 1, t0: 0 };   // いま鳴らしている声のちがい（step：音階のずらし　sp：速さ）
  function voiceVariant(id) {
    const h1 = hash(String(id) + 'step'), h2 = hash(String(id) + 'speed');
    return { step: [-1, 0, 1][Math.floor(h1 * 3) % 3], sp: 0.86 + h2 * 0.28 };
  }
  function shiftRatio(f) {   // f にいちばん近い音を、音階の中で step 段ずらしたときの比
    if (!VV.step) return 1;
    let i = 0, best = Infinity;
    PENTA.forEach((p, j) => { const d = Math.abs(Math.log(p / f)); if (d < best) { best = d; i = j; } });
    const k = Math.max(0, Math.min(PENTA.length - 1, i + VV.step));
    return PENTA[k] / PENTA[i];
  }
  const vt = t => VV.t0 + (t - VV.t0) * VV.sp;   // 鳴きはじめからの時間を、速さに合わせてのばす・ちぢめる

  // ひと粒の音：f0 から f1 へすべりながら、ふわっと出て消える
  function blip(ac, out, t, o) {
    const k = shiftRatio(o.f1 || o.f0);
    o = { ...o, f0: o.f0 * k, f1: (o.f1 || o.f0) * k, f2: o.f2 ? o.f2 * k : 0, dur: o.dur * VV.sp, glide: (o.glide || 0.05) * VV.sp };
    t = vt(t);
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t);
    osc.frequency.exponentialRampToValueAtTime(o.f1 || o.f0, t + (o.glide || 0.05));
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
    if (o.vib) {
      const v = ac.createOscillator(), va = ac.createGain();
      v.frequency.value = o.vib[0]; va.gain.setValueAtTime(0, t); va.gain.linearRampToValueAtTime(o.vib[1], t + o.dur * 0.6);
      v.connect(va).connect(osc.frequency); v.start(t); v.stop(t + o.dur + 0.1);
    }
    const a = o.attack || 0.012;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(g).connect(out);
    osc.start(t); osc.stop(t + o.dur + 0.05);
  }
  // 空気の音（鼻を鳴らす・羽ばたく、など）
  function puff(ac, out, t, freq, q, peak, dur) {
    t = vt(t); dur *= VV.sp;
    const n = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = n; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp).connect(g).connect(out); s.start(t);
  }

  const ANIMAL_VOICE = {
    // ホンドタヌキ：おなかの太鼓みたいな、まるい「ポン、ポコッ」
    tanuki(ac, out, t) {
      [[0, N.G4, 0.38, 0.5], [0.26, N.E4, 0.26, 0.42], [0.42, N.G4, 0.3, 0.55]].forEach(([dt, f, pk, dur]) => {
        blip(ac, out, t + dt, { f0: f * 1.6, f1: f, glide: 0.035, dur, peak: pk, attack: 0.006 });
        blip(ac, out, t + dt, { type: 'triangle', f0: f * 2 * 1.4, f1: f * 2, glide: 0.03, dur: dur * 0.4, peak: pk * 0.12, attack: 0.004 });
      });
    },
    // シマエナガ：小さな体で、細かく転がる「チュリリリ、チー」
    shimaenaga(ac, out, t) {
      for (let i = 0; i < 6; i++) {
        const f = i % 2 ? N.G6 : N.A6;
        blip(ac, out, t + i * 0.055, { f0: f * 0.88, f1: f, glide: 0.025, dur: 0.07, peak: 0.13, attack: 0.004 });
      }
      blip(ac, out, t + 0.42, { f0: N.E6, f1: N.G6, f2: N.G6 * 0.97, glide: 0.06, dur: 0.38, peak: 0.12, attack: 0.01, vib: [11, 18] });
    },
    // ニホンモモンガ：ちいさく上がる「キュッ、キュッ」
    momonga(ac, out, t) {
      [[0, N.E5, N.A5], [0.2, N.G5, N.C6]].forEach(([dt, a, b]) => {
        blip(ac, out, t + dt, { f0: a, f1: b, f2: b * 0.9, glide: 0.07, dur: 0.16, peak: 0.2, attack: 0.008 });
        blip(ac, out, t + dt, { f0: a * 2, f1: b * 2, glide: 0.07, dur: 0.1, peak: 0.03, attack: 0.008 });
      });
    },
    // ヤマネ：ねむたそうな、ほそい「ピィ〜…」
    yamane(ac, out, t) {
      blip(ac, out, t, { f0: N.D6, f1: N.E6, f2: N.C6, glide: 0.12, dur: 0.95, peak: 0.12, attack: 0.08, vib: [5, 14] });
      blip(ac, out, t + 0.72, { f0: N.A5, f1: N.A5, f2: N.G5, glide: 0.05, dur: 0.55, peak: 0.05, attack: 0.05 });
      puff(ac, out, t + 0.05, 5000, 1.2, 0.025, 0.6);
    },
    // ニホンノウサギ：はずむように上がっていく「ぷっぷっぷぅ♪」
    usagi(ac, out, t) {
      [[0, N.E5, 0.09, 0.2], [0.13, N.G5, 0.09, 0.2], [0.26, N.A5, 0.34, 0.22]].forEach(([dt, f, dur, pk], i) => {
        blip(ac, out, t + dt, { f0: f * 0.8, f1: f, f2: i === 2 ? f * 1.06 : f, glide: 0.04, dur, peak: pk, attack: 0.01, vib: i === 2 ? [9, 10] : null });
        blip(ac, out, t + dt, { type: 'triangle', f0: f * 2 * 0.8, f1: f * 2, glide: 0.04, dur: dur * 0.6, peak: pk * 0.08, attack: 0.01 });
        puff(ac, out, t + dt, 2200, 2, 0.035, 0.04);
      });
    },
    // ヤンバルクイナ：森にひびく、高くて元気な「キョッ、キョキョキョッ」
    yanbaru(ac, out, t) {
      [[0, N.A5, 0.16], [0.24, N.G5, 0.1], [0.34, N.G5, 0.1], [0.44, N.E5, 0.14]].forEach(([dt, f, dur]) => {
        blip(ac, out, t + dt, { f0: f * 1.25, f1: f, glide: 0.03, dur, peak: 0.2, attack: 0.004 });
        blip(ac, out, t + dt, { type: 'triangle', f0: f * 2 * 1.25, f1: f * 2, glide: 0.03, dur: dur * 0.6, peak: 0.05, attack: 0.004 });
        puff(ac, out, t + dt, 3200, 3, 0.025, 0.03);
      });
    },
    // イリオモテヤマネコ：ちいさく甘える「ニャッ…ニャー」
    iriomote(ac, out, t) {
      blip(ac, out, t, { f0: N.E5, f1: N.A5, f2: N.G5, glide: 0.05, dur: 0.16, peak: 0.16, attack: 0.01 });
      blip(ac, out, t + 0.24, { f0: N.G5, f1: N.A5, f2: N.E5, glide: 0.12, dur: 0.5, peak: 0.15, attack: 0.03, vib: [6, 8] });
      blip(ac, out, t + 0.24, { type: 'triangle', f0: N.G5 * 2, f1: N.A5 * 2, f2: N.E5 * 2, glide: 0.12, dur: 0.35, peak: 0.03, attack: 0.03 });
    },
  };
  const hasVoice = kind => Object.prototype.hasOwnProperty.call(ANIMAL_VOICE, kind);
  // 声ごとの大きさをそろえる
  const VOICE_GAIN = { tanuki: 0.8, shimaenaga: 1.6, momonga: 1.15, yamane: 1.9, usagi: 1.2, yanbaru: 1.1, iriomote: 1.45 };

  // 動物の声を鳴らす　vol：大きさ（0〜1）　pan：聞こえる向き（-1 左 〜 1 右）
  function animalVoice(kind, vol = 1, pan = 0, who = myWho(), dest = null) {   // dest：こだまのとき、こだま専用の通り道へ
    if (!audio) return; wakeAudio();
    if (!hasVoice(kind)) kind = 'tanuki';
    const t = audio.currentTime + 0.02;
    const out = audio.createGain(); out.gain.value = VOICE_GAIN[kind] * vol;
    const lp = audio.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000; lp.Q.value = 0.7;
    out.connect(lp);
    let dry = lp;
    if (audio.createStereoPanner) { const p = audio.createStereoPanner(); p.pan.value = pan; lp.connect(p); dry = p; }
    if (dest) dry.connect(dest);   // こだま：響きは通り道の中でかける
    else {
      dry.connect(audio.destination);
      const send = audio.createGain(); send.gain.value = 0.9;   // 今までと同じ「部屋の響き」をかける
      dry.connect(send).connect(getReverb());
    }
    VV = { ...voiceVariant(who), t0: t };
    ANIMAL_VOICE[kind](audio, out, t);
    VV = { step: 0, sp: 1, t0: 0 };
  }

  // キラキラ（星の子の気配）。左右と大きさで、光のある方を知らせる
  function twinkle(diff, vol) {
    if (!audio) return; wakeAudio();
    const t = audio.currentTime + 0.02, pan = Math.max(-1, Math.min(1, diff / 90));
    [2093, 2637.02, 3135.96].forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.05 * vol, t + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.6);
      let n = o.connect(g);
      if (audio.createStereoPanner) { const p = audio.createStereoPanner(); p.pan.value = pan; n = n.connect(p); }
      n.connect(audio.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.7);
    });
  }
  // 星の子の声：ファ・ド・ラのあたたかい和音が、少し下から「ぽわん」と持ち上がって、ゆっくり消えていく
  function starVoice(diff) {
    if (!audio) return; wakeAudio();
    const t = audio.currentTime + 0.02, pan = Math.max(-1, Math.min(1, diff / 90));
    const out = audio.createGain(); out.gain.value = 0.9;
    const lp = audio.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.5;
    out.connect(lp);
    let dry = lp;
    if (audio.createStereoPanner) { const p = audio.createStereoPanner(); p.pan.value = pan; lp.connect(p); dry = p; }
    dry.connect(audio.destination);
    const send = audio.createGain(); send.gain.value = 1.2; dry.connect(send).connect(getReverb());   // 余韻を長めに
    [[349.23, 0, 1], [523.25, 0.08, 0.7], [880, 0.16, 0.4]].forEach(([f, dl, a]) => {
      const t0 = t + dl;
      [[1, 1], [1.004, 0.45], [2, 0.12]].forEach(([m, b]) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f * m * 0.92, t0); o.frequency.setTargetAtTime(f * m, t0, 0.09);   // ぽわん
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.07 * a * b, t0 + 0.5);            // ふわっと上がって
        g.gain.setTargetAtTime(0.0001, t0 + 0.5, 1.1);                     // ゆっくり消える
        o.connect(g).connect(out); o.start(t0); o.stop(t0 + 5);
      });
    });
  }

  let echoBusNode = null;
  function echoBus() {   // こだま専用の通り道：声 → 響き → 音量 → スピーカー。止めるときは、この音量を短く下げる
    if (!audio) return null;
    if (echoBusNode) return echoBusNode.input;
    const input = audio.createGain(), out = audio.createGain(), send = audio.createGain(), conv = audio.createConvolver();
    conv.buffer = getReverb().buffer; send.gain.value = 0.9;
    input.connect(out); input.connect(send).connect(conv).connect(out); out.connect(audio.destination);
    echoBusNode = { input, out };
    return input;
  }
  function echoFade() {   // 鳴っている途中の声も、0.25秒でフェードアウトして切る
    const n = echoBusNode; echoBusNode = null;
    if (!n || !audio) return;
    const t = audio.currentTime;
    try { n.out.gain.cancelScheduledValues(t); n.out.gain.setValueAtTime(n.out.gain.value, t); n.out.gain.linearRampToValueAtTime(0, t + 0.25); } catch (_) {}
    setTimeout(() => { try { n.out.disconnect(); n.input.disconnect(); } catch (_) {} }, 400);
  }
  function echoVoice(kind, vol, pan, who) {
    animalVoice(kind, vol, pan, who, echoBus());
  }

  return {
    start, setScene, toggle, setLevel,
    get enabled() { return bgmOn; },
    get level() { return bgmLevel; },
    get title() { return sceneTrack ? BGM[sceneTrack].title : ''; },
    chime, hugSound, starTick, twinkle, starVoice,
    storyChime: () => tone([784, 1047], 0.09, 0.05, 0.25),
    animalVoice, echoVoice, echoFade, hasVoice,
  };
};
