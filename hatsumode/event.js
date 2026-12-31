'use strict';
// 初詣の入口・参拝先・記録・共有。準備中に閉じた画面へ遅れて戻らないようにする。
window.mountHatsumode = function ({ animal, owner, bell, preview, account, reconnectAccount, rpc, testMode }) {
  const h = window.Hatsumode, art = window.HatsumodeArt;
  if (!h || !art || !window.createHatsumodeVisit || !window.HTMLDialogElement) return;
  const visit = window.createHatsumodeVisit({ bell });
  const room = document.getElementById('roomEma'), records = document.getElementById('pastEma');
  const day = () => h.today(preview);
  const storageKey = (mode = preview) => (mode ? 'antipode-ema-preview-' : 'antipode-ema-') + owner();
  const sync = window.createEmaSync?.({ account, key:storageKey, rpc,
    storage:{ getItem:k=>localStorage.getItem(k), setItem:(k,v)=>localStorage.setItem(k,v) } });
  const notSynced = '同期できませんでした。通信が戻ったら「これまでの絵馬」を開いてね。';
  let updateGift;
  async function flush() {
    if (!sync) return true;
    const modes = testMode ? [false,true] : [false];
    const done = await Promise.all(modes.map(mode => {
      const work = sync.run(mode,true);
      if (mode === preview) updateGift?.(work);
      return work;
    }));
    return done.every(Boolean);
  }
  function connected() {
    if (!sync) return;
    flush();
    if (dialog.open && dialog.classList.contains('hm-album')) album();
  }
  function disconnect() {
    sync?.cancel();
    if (dialog.open) close();
  }
  const dialog = document.createElement('dialog');
  dialog.id = 'hatsumode';
  document.body.append(dialog);
  let downloadUrl, back, fromRecords, generation = 0;
  let listScroll = 0;
  let boundaryTimer;
  function refresh() {
    const now = day();
    room.hidden = !h.available(now);
    if (preview) return;
    // 通常は1分ごとの更新に任せ、開始と終了の直前だけ日本時間の0時にも更新する。
    if (boundaryTimer != null) window.clearTimeout(boundaryTimer);
    const { year } = h.tokyoDate(now);
    const next = room.hidden ? (year+1)+'-01-01' : year+'-01-16';
    const delay = Date.parse(next+'T00:00:00+09:00') - now.getTime();
    boundaryTimer = delay > 0 && delay <= 120000 ? window.setTimeout(refresh,delay) : null;
  }
  function cleanup() {
    generation++;
    updateGift = null;
    visit.stop();
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = null;
  }
  function close() {
    cleanup();
    dialog.close();
    dialog.replaceChildren();
  }
  function reset() {
    disconnect();
    try {
      localStorage.removeItem('antipode-ema-' + owner());
      localStorage.removeItem('antipode-ema-preview-' + owner());
    } catch {}
  }
  function el(tag, cls, text) {
    const x = document.createElement(tag);
    if (cls) x.className = cls;
    if (text) x.textContent = text;
    return x;
  }
  function button(text, action, cls) {
    const b = el('button',cls,text);
    b.type = 'button';
    b.onclick = action;
    return b;
  }
  function screen(title, previous, kind = '') {
    cleanup();
    back = previous;
    const header = el('header');
    const x = button('×',close);
    x.setAttribute('aria-label','閉じる');
    const heading = el('h2','',title);
    heading.tabIndex = -1;
    header.append(back ? button('‹ 戻る',back) : el('span'),heading,x);
    const body = el('div','hm-body');
    dialog.className = kind;
    dialog.setAttribute('aria-label',title);
    dialog.replaceChildren(header,body);
    if (preview) header.append(el('small','hm-preview','元日プレビュー'));
    if (!dialog.open) dialog.showModal();
    heading.focus({preventScroll:true});
    return body;
  }
  const hint = text => el('p','hm-note',text);
  function home() {
    const b = screen('星空の初詣',null,'hm-home');
    b.append(el('div','hm-night'),el('p','hm-period','一月一日 〜 十五日'),
      el('p','hm-lead','遠くのあの場所に向かって、\nそっと、今年の願いを。'));
    b.append(hint('星空の初詣は、遠くから手を合わせる\n気持ちを楽しむ、アプリの中のお参りです。\n絵馬はその記念にお届けします。'));
    if (h.available(day())) b.append(button('お参りにいく',list,'hm-main'));
    else b.append(hint('今年のお参りはおしまいです。また来年。'));
    b.append(button('これまでの絵馬を見る',album,'hm-link'));
  }
  function history() {
    try { return h.read(localStorage, storageKey()); } catch { return null; }
  }
  function thumbnail(p) {
    const canvas = el('canvas','hm-view');
    canvas.width = 468; canvas.height = 232;
    canvas.setAttribute('aria-hidden','true');
    art.load('places').then(img => art.view(canvas.getContext('2d'),img,p.tile,0,0,468,232))
      .catch(() => { canvas.hidden = true; });
    return canvas;
  }
  function list() {
    if (!h.available(day())) return home();
    const b = screen('お参りにいく',home);
    const { year } = h.tokyoDate(day());
    const got = new Set((history() || []).filter(r => r.year === year).map(r => r.id));
    const badges = new Map();
    b.append(hint('お参りする場所を選んでね'));
    for (const p of h.places) {
      const row = button('',() => { listScroll = b.scrollTop; detail(p); },'hm-row');
      const words = el('span','',p.name);
      words.prepend(el('small','',p.area));
      const badge = el('small','',got.has(p.id) ? '参拝済' : '›');
      badges.set(p.id,badge);
      row.append(thumbnail(p),words,badge);
      b.append(row);
    }
    b.scrollTop = listScroll;
    const stamp = generation;
    sync?.run(preview).then(ok => {
      if (!ok || generation !== stamp) return;
      for (const e of history() || []) {
        if (e.year === year && badges.has(e.id)) badges.get(e.id).textContent = '参拝済';
      }
    });
  }
  function detail(p, error) {
    const b = screen(p.name,list);
    b.append(thumbnail(p),el('p','hm-period',p.area + (p.id === 'ise' ? '　内宮' : '')),
      el('p','hm-about',p.about),hint('この先で位置情報とコンパスを使います。\n今いる場所は絵馬に残りません。'));
    if (error) {
      const note = el('p','hm-error',error);
      note.setAttribute('role','alert');
      b.append(note);
    }
    b.append(button('この場所を向く',() => pray(p),'hm-main'));
    const { year } = h.tokyoDate(day());
    const old = (history() || []).find(e => e.id === p.id && e.year === year);
    if (old) b.append(button('今年の絵馬を見る',()=>showEma(old,()=>detail(p)),'hm-link'));
  }
  function pray(p) {
    // 「この場所を向く」を押した日を使い、最終日の参拝も日付をまたいで完了できるようにする。
    const startedAt = day();
    if (!h.available(startedAt)) return home();
    const chosen = animal(), name = storageKey();
    const b = screen(p.name,() => detail(p),'hm-approach');
    const stage = el('div','hm-stage');
    const line = el('p','hm-direction','今いる場所を確認しています…');
    line.setAttribute('role','status');
    const pad = el('div','hm-turn','左右にスワイプ・ドラッグ / ← →');
    pad.hidden = true;
    pad.tabIndex = 0;
    pad.setAttribute('role','slider');
    pad.setAttribute('aria-label','向いている方角');
    pad.setAttribute('aria-valuemin','0');
    pad.setAttribute('aria-valuemax','359');
    pad.setAttribute('aria-valuenow','0');
    const pet = el('canvas','hm-pet');
    pet.width = pet.height = 256;
    const compass = el('div','hm-compass');
    compass.append(el('i','hm-bead'));
    const sparks = el('div','hm-sparks');
    for (let i=0; i<12; i++) {
      const star = el('i','',i%3===0 ? '✦' : '·');
      star.style.left = (20+i*17%60)+'%';
      star.style.animationDelay = (i*.2)+'s';
      sparks.append(star);
    }
    sparks.setAttribute('aria-hidden','true');
    stage.append(el('div','hm-snow'),pet,sparks,line,compass,pad);
    b.append(stage);
    visit.start(stage,p,chosen,() => {
      if (name !== storageKey()) return home();
      let result;
      try { result = h.receive(localStorage,name,startedAt,p.id,chosen); }
      catch {
        // 保存できないときも画像だけは持ち帰れる。
        const { year, day:visitDay } = h.tokyoDate(startedAt);
        return showEma({ id:p.id, animal:chosen, year, day:visitDay },list,
          '端末に記録できませんでした。画像を保存してね。');
      }
      if (!result) return home();
      showEma(result.entry,list,result.repeat ? '今年の絵馬をもう一度。' : 'お参りの記念に、絵馬が届きました。',sync?.run(preview));
    },error => detail(p,error));
  }

  async function syncAlbum(stamp) {
    if (!sync) return false;
    // サーバーだけが復旧した場合は online が来ない。履歴からも再接続する。
    if (!account()) await reconnectAccount();
    // 接続完了時の connected() が一覧を描き直した場合も、古い処理はここで終える。
    return generation === stamp && sync.run(preview);
  }
  function album() {
    const b = screen('これまでの絵馬',fromRecords ? null : home,'hm-album');
    const rows = history();
    if (!rows) return b.append(hint('端末の記録を読み込めませんでした。'));
    const status = hint('絵馬を同期しています…');
    status.setAttribute('role','status');
    b.append(status);
    drawRows(b,rows);
    const stamp = generation;
    syncAlbum(stamp).then(ok => {
      if (generation !== stamp) return;
      const latest = history() || rows;
      if (JSON.stringify(latest) !== JSON.stringify(rows)) {
        const scroll = b.scrollTop, focus = document.activeElement?.dataset?.ema;
        b.replaceChildren(status);
        drawRows(b,latest);
        b.scrollTop = scroll;
        if (focus) [...b.children].find(row => row.dataset.ema === focus)?.focus({preventScroll:true});
      }
      if (!ok) status.textContent = notSynced;
      else if (!latest.length) status.textContent = 'まだ絵馬はありません。\n1月1日から15日に、窓際の絵馬からお参りできます。';
      else status.remove();
    });
  }
  function drawRows(b,rows) {
    for (const e of rows) {
      const p = h.byId.get(e.id);
      const row = button('',()=>showEma(e,album),'hm-row');
      row.dataset.ema = e.year + ':' + e.id;
      const text = el('span','',p.name);
      text.prepend(el('small','',h.label(e)));
      row.append(thumbnail(p),text,el('small','','›'));
      b.append(row);
    }
  }
  async function showEma(entry, previous, note = '', pending) {
    const place = h.byId.get(entry.id);
    const b = screen('参拝記念の絵馬',previous,'hm-gift');
    const stamp = generation;
    const status = hint('絵馬を準備しています…');
    status.setAttribute('role','status');
    b.append(status);
    if (pending) {
      const message = hint('絵馬を同期しています…');
      message.setAttribute('role','status');
      b.append(message);
      let latest;
      updateGift = async work => {
        if (latest === work) return;
        latest = work;
        message.textContent = '絵馬を同期しています…';
        const ok = await work;
        if (generation !== stamp || latest !== work) return;
        const current = history()?.find(r => r.year === entry.year && r.id === entry.id);
        if (ok && current && (current.day !== entry.day || current.animal !== entry.animal)) {
          return showEma(current,previous,'今年最初のお参りの絵馬です。');
        }
        message.textContent = ok && current?.synced ? 'アカウントに保存しました。' : notSynced;
      };
      updateGift(pending);
    }
    try {
      const canvas = await art.ema(entry);
      if (stamp !== generation) return;
      b.prepend(canvas);
      status.textContent = note || h.label(entry) + '　' + place.name;
      const blob = await new Promise(done=>canvas.toBlob(done,'image/png'));
      if (stamp !== generation) return;
      if (!blob) throw new Error();
      const filename = 'Antipode-'+entry.year+'-'+place.name+'.png';
      downloadUrl = URL.createObjectURL(blob);
      const save = el('a','hm-save','画像を保存');
      save.href = downloadUrl; save.download = filename;
      const actions = el('div','hm-actions');
      actions.append(save,button('Xでシェア',()=>share(actions,entry,blob,filename),'hm-main'));
      b.append(actions);
      if (!fromRecords) b.append(button('これまでの絵馬を見る',album,'hm-link'));
    } catch {
      if (stamp !== generation) return;
      status.textContent = '絵馬を準備できませんでした。';
      b.append(button('もう一度試す',()=>showEma(entry,previous,note),'hm-link'));
    }
  }
  // #51 と同じく、直接共有と画像保存＋Xの投稿画面の両方を用意する。
  function share(actions,entry,blob,filename) {
    const text = h.post(entry);
    const container = actions.parentNode;
    actions.lastElementChild.remove();
    const save = actions.firstElementChild;
    const compose = el('a','hm-save','Xへ（文のみ）');
    compose.href = 'https://x.com/intent/tweet?text=' + encodeURIComponent(text);
    compose.target = '_blank'; compose.rel = 'noopener noreferrer';
    actions.append(compose);
    const note = hint('画像を保存してから、Xの投稿画面で添付してね。');
    container.insertBefore(el('p','hm-message',text),actions);
    container.insertBefore(note,actions);
    let primary = save;
    try {
      const files = [new File([blob],filename,{type:'image/png'})];
      const data = { files,text };
      if (navigator.share && navigator.canShare?.({files}) && navigator.canShare(data)) {
        const native = button('画像と文を共有', async () => {
          native.disabled = true;
          try { await navigator.share(data); }
          catch (e) { if (e.name !== 'AbortError') note.textContent = '画像を保存して、Xで添付してね。'; }
          finally { native.disabled = false; }
        },'hm-main');
        container.insertBefore(native,note);
        note.textContent = '共有先でXを選んでね。画像が付かないときは、保存してから添付できます。';
        primary = native;
      }
    } catch { /* 画像共有を判定できない端末でも保存と手動添付は使える。 */ }
    if (primary === save) save.className = 'hm-main';
    primary.focus({preventScroll:true});
    primary.scrollIntoView({block:'nearest'});
  }
  room.onclick = () => { fromRecords = false; listScroll = 0; home(); };
  records.hidden = false;
  records.onclick = () => { fromRecords = true; album(); };
  dialog.oncancel = e => { e.preventDefault(); if (back) back(); else close(); };
  window.addEventListener('pagehide', () => { if (dialog.open) close(); });
  refresh();
  window.addEventListener('online', () => {
    if (!sync) return;
    if (account()) connected();
    else reconnectAccount(); // 成功時は initAccount から connected が呼ばれる
  });
  return { refresh, reset, close, connected, disconnect, flush };
};
