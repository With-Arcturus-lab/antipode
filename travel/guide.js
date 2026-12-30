// 紹介カードの表示と画面遷移。位置情報・コンパス・記録はアプリ本体が扱う。
window.createTravelGuide = function ({
  lang, places, localTime, loadStamps, openTravel, openStamps, resumeStamps,
  permissionError, alreadyAllowed, prepare, cancelPrepare, enter, returnHome, help
}) {
  const catalog = window.TravelCatalog;
  if (!catalog || !['ja', 'en'].includes(lang) || !window.HTMLDialogElement) return null;
  const placesById = new Map(places.map(place => [place.id, place]));
  let cards = new Map(), pendingMail = new Set();
  let catalogRequest = null;
  let roomOpener = null;
  const t = (ja, en) => lang === 'ja' ? ja : en;
  const byId = id => document.getElementById(id);
  const root = document.createElement('dialog');
  root.id = 'travelGuide';
  document.body.append(root);
  // 閉じる操作に合わせて、地球儀に戻すフォーカスの枠だけを制御する。
  const globe = byId('globe');
  let pointerInput = false;
  for (const target of [globe, root]) {
    target.addEventListener('pointerdown', () => { pointerInput = true; }, true);
    target.addEventListener('keydown', () => {
      pointerInput = false;
      globe.classList.remove('tg-pointer-return');
    }, true);
  }
  globe.addEventListener('blur', () => globe.classList.remove('tg-pointer-return'));
  const screens = [];
  const top = () => screens[screens.length - 1];
  const list = byId('travelModal'), album = byId('stampModal');
  root.append(list, album);
  const otherSide = { antipode: true, n: t('地球の裏側', 'The other side of Earth') };
  const closeLabel = t('自室に戻る', 'Back to my room');
  const backLabel = t('戻る', 'Back');
  const todayLabel = t('世界を向く', 'Face the world');
  const albumLabel = t('スタンプ帳', 'Stamp book');
  const introLabel = t('場所を知る', 'Explore this place');
  const pendingLabel = t('お便り準備中', 'Postcard in preparation');
  const readyLabel = t('絵はがきあり', 'Postcard available');
  const letter = '<svg class="tg-letter" aria-hidden="true" viewBox="0 0 24 18" shape-rendering="crispEdges">'+
    '<path fill="#171e38" d="M1 0h22v1h1v16h-1v1H1v-1H0V1h1z"/>'+
    '<path fill="#ebbc77" d="M1 1h22v15H1z"/><path fill="#ffe5af" d="M1 4l10 6-10 5zm22 0-10 6 10 5z"/>'+
    '<path fill="#d39554" d="M1 3h22L12 12z"/><path fill="#fff1cb" d="M1 1h22v1L12 10 1 2zM2 15l10-6 10 6z"/>'+
    '<path fill="#b93f39" d="M10 8h4v1h1v4h-1v1h-4v-1H9V9h1z"/><path fill="#ff9160" d="M10 9h3v1h-2v1h-1z"/></svg>';
  function pendingPost(date) {
    const box = node('tg-pending', '<div class="tg-night" aria-hidden="true">'+letter+'</div>');
    box.append(paragraph('tg-mail-title', pendingLabel));
    box.append(paragraph('tg-mail-note', date
      ? t('初めて向いた日は記録済みです。\n切手ができたらスタンプ帳に届きます。', 'When the stamp arrives, it will appear with your first visit date.')
      : t('今ここを向くと、記録が残ります。\n切手ができたらスタンプ帳に届きます。', 'Face this place now and the stamp will appear in your book when it arrives.')));
    return box;
  }
  const icons = {
    back: '<path d="m15 5-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
    next: '<path d="m9 5 7 7-7 7"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
    book: '<path d="M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>',
    pin: '<path d="M12 22S4 14 4 10a8 8 0 0 1 16 0q0 4-8 12Z"/><circle cx="12" cy="10" r="2.5"/>'
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
  function button(label, fn, cls = '', aria = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.innerHTML = label;
    if (aria) b.setAttribute('aria-label', aria);
    b.addEventListener('click', fn);
    return b;
  }
  function node(cls, html = '') {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    return el;
  }
  // JSONから受け取る原稿はHTMLとして解釈しない。
  function paragraph(cls, text) {
    const el = node(cls);
    el.textContent = text;
    return el;
  }
  function updateClock() {
    const screen = top();
    const time = screen?.place && screen.el.querySelector('time');
    if (time) time.textContent = localTime(screen.place.tz);
  }
  // 一覧とスタンプ帳は既存のDOMを使う。戻ると検索語・スクロール位置・フォーカスを復元。
  function push(el, title, place) {
    const prev = top();
    if (prev && !prev.el.classList.contains('hidden')) {
      prev.focus = document.activeElement;
      prev.scroll = prev.scroller.scrollTop;
      prev.el.classList.add('hidden');
    }
    el.classList.remove('hidden');
    if (!el.isConnected) root.append(el);
    const scroller = el.querySelector('#travelList, #stampGrid') || el;
    screens.push({el, title, place, scroller});
    root.setAttribute('aria-label', title);
    if (!root.open) root.showModal();
    scroller.scrollTop = 0;
    el.tabIndex = -1;
    el.focus({preventScroll:true});
    updateClock();
  }
  function removeTop() {
    top().cancel?.();
    const {el} = screens.pop();
    if (el === list || el === album) el.classList.add('hidden');
    else el.remove();
  }
  function close() {
    while (screens.length) removeTop();
    root.close();
    returnHome();
    const opener = roomOpener || globe;
    opener.focus({preventScroll:true});
    globe.classList.toggle('tg-pointer-return', opener === globe && pointerInput);
    pointerInput = false;
    roomOpener = null;
  }
  function back() {
    if (screens.length <= 1) return close();
    removeTop();
    const prev = top();
    prev.el.classList.remove('hidden');
    root.setAttribute('aria-label', prev.title);
    if (prev.el === album) prev.focus = resumeStamps(prev.focus);
    prev.scroller.scrollTop = prev.scroll;
    (prev.focus?.isConnected && prev.el.contains(prev.focus) ? prev.focus : prev.el).focus({preventScroll:true});
    updateClock();
  }
  root.addEventListener('cancel', e => { e.preventDefault(); back(); });
  root.addEventListener('click', e => {
    if (e.target === list || e.target === album || e.target === root) back();
  });
  for (const sheet of [list, album]) {
    sheet.querySelector('.sheet').prepend(button(icon('back'), back, 'tg-back', backLabel));
    sheet.querySelector('.xClose').setAttribute('aria-label', closeLabel);
  }
  // 検索で行が入れ替わるたびに、公開中の場所だけに封筒を付ける。
  const listKey = node('tg-mail-key', letter + readyLabel);
  byId('travelList').before(listKey);
  const albumKey = node('tg-mail-key', '<span class="tg-waiting">'+letter+'</span>'+pendingLabel);
  byId('stampGrid').before(albumKey);
  function decorateList() {
    listKey.hidden = !cards.size;
    list.querySelectorAll('.trow').forEach(row => {
      if (!cards.has(row.dataset.id)) return;
      const mark = node('tg-ready', letter);
      mark.setAttribute('role', 'img');
      mark.setAttribute('aria-label', readyLabel);
      row.querySelector('.nm').after(mark);
    });
  }
  // スタンプ帳だけは取得済みなら切手から開く。未取得の絵柄は読み込まない。
  function decorateAlbum() {
    albumKey.hidden = !pendingMail.size;
    album.querySelectorAll('.stamp[data-place-id]').forEach(cell => {
      const place = placesById.get(cell.dataset.placeId);
      if (!place) return;
      const card = cards.get(place.id);
      const got = cell.classList.contains('got');
      const flag = cell.querySelector('.f');
      const b = button('', () => {
        const date = got && loadStamps()[place.id];
        if (date) viewStamp(place, date, flag.textContent);
        else describe(place);
      }, cell.className);
      b.dataset.placeId = place.id;
      b.append(...cell.childNodes);
      if (card && got) {
        const art = stampImage(card);
        art.loading = 'lazy';
        art.addEventListener('error', () => { flag.hidden = false; });
        flag.hidden = true;
        b.prepend(art);
      }
      const waiting = pendingMail.has(place.id);
      if (waiting && got) {
        const badge = document.createElement('span');
        badge.className = 'tg-waiting';
        badge.innerHTML = letter;
        flag.append(badge);
      } else if (!got && (card || waiting)) {
        flag.hidden = true;
        b.prepend(waiting ? node('tg-waiting', letter) : node('tg-stamp-outline'));
      }
      const status = waiting ? pendingLabel : card ? readyLabel : '';
      const action = got ? t('取得済み', 'Collected') : t('未取得', 'Not collected');
      b.setAttribute('aria-label', [place.n, status, action].filter(Boolean).join(t('、', ', ')));
      cell.replaceWith(b);
    });
  }
  async function showAlbum(focusId) {
    if (!root.open) roomOpener = byId('roomStamps');
    if (!cards.size && !await loadCards(albumLabel)) return;
    openStamps();
    push(album, albumLabel);
    if (focusId) {
      const stamp = Array.from(album.querySelectorAll('button[data-place-id]')).find(b => b.dataset.placeId === focusId);
      stamp?.scrollIntoView({block:'center'});
      stamp?.focus({preventScroll:true});
    }
  }
  function showList() {
    openTravel();
    push(list, t('場所を探す', 'Find a place'));
  }
  function panel(title, body, place, footer) {
    const screen = node('tg-screen');
    const bar = document.createElement('header');
    const heading = document.createElement('h2');
    heading.textContent = title;
    bar.append(button(icon('back'), back, '', backLabel), heading, button(icon('close'), close, '', closeLabel));
    const center = node('tg-center');
    center.append(body);
    if (footer) center.append(footer);
    screen.append(bar, center);
    push(screen, title, place);
  }
  function stampImage(card) {
    const image = new Image();
    image.className = 'tg-stamp';
    image.alt = card.copy.stampAlt;
    image.addEventListener('error', () => image.remove());
    image.src = card.stamp;
    return image;
  }
  // 消印は詳細画面だけに重ね、切手の原画と保存済みの記録は変更しない。
  function postmark(date) {
    const mark = node('tg-postmark', `
      <svg viewBox="0 0 220 124" aria-hidden="true" focusable="false" fill="none" stroke="currentColor">
        <g stroke-width="1.6" stroke-linecap="round">
          <path d="M3 37c30-10 60 17 99 0M2 51c30-10 58 17 96 0M3 65c30-10 59 17 94 0"/>
          <circle cx="158" cy="62" r="60" stroke-width="2.2" stroke-linecap="butt" stroke-dasharray="39 1 6 1.5 17 .7 31 1"/>
          <circle cx="158" cy="62" r="56.5" stroke-width="1"/>
          <path d="M108 45h100M108 78h100"/>
          <path stroke-linejoin="round" d="M145 92l27-6-12 19-4-9zM156 96l16-10"/>
        </g>
        <path id="tg-postmark-arc" stroke="none" d="M117 62a41 41 0 0 1 82 0"/>
        <g text-anchor="middle" fill="currentColor" stroke="none">
          <text font-family="Georgia,serif" font-weight="bold" font-size="13" letter-spacing="2.4"><textPath href="#tg-postmark-arc" startOffset="50%">ANTIPODE</textPath></text>
          <text class="tg-postmark-date" x="158" y="68" font-size="18" font-weight="bold" font-family="monospace" textLength="101" lengthAdjust="spacingAndGlyphs"></text>
          <path d="M129 85l1.5 5 4.5 1.5-4.5 1.5-1.5 5-1.5-5-4.5-1.5 4.5-1.5zM187 85l1.5 5 4.5 1.5-4.5 1.5-1.5 5-1.5-5-4.5-1.5 4.5-1.5z"/>
        </g>
      </svg>`);
    // 端末のタイムゾーンにかかわらず、記録された暦日をそのまま使う。
    mark.querySelector('.tg-postmark-date').textContent = date.replace(/-/g, '.');
    return mark;
  }
  function viewStamp(place, date, flag) {
    const card = cards.get(place.id);
    const body = node('tg-panel tg-collection');
    const frame = node('tg-frame');
    // 専用の絵がない街や画像を読み込めないときも、国旗と取得日を残す。
    const showFlag = () => {
      const fallback = paragraph('tg-flag-stamp', flag);
      fallback.setAttribute('aria-hidden', 'true');
      frame.classList.remove('tg-stamped');
      frame.replaceChildren(fallback);
    };
    if (card) {
      const image = stampImage(card);
      image.addEventListener('error', showFlag);
      frame.append(image);
      if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        frame.classList.add('tg-stamped');
        frame.append(postmark(date));
      }
    } else showFlag();
    const name = document.createElement('h3');
    name.textContent = place.n;
    const country = document.createElement('small');
    country.textContent = place.c;
    name.append(country);
    body.append(frame, name, paragraph('tg-collected', t('初めて向いた日　','First visit · ') + date));
    if (card) body.append(fact(card));
    else if (pendingMail.has(place.id)) body.append(node('tg-mail-key tg-mail-status', letter + pendingLabel));
    body.append(button(t('この場所を知る','Explore this place')+icon('next'), () => describe(place), 'tg-primary'));
    panel(t('旅の切手','Travel stamp'), body);
  }
  function postcard(place, detail) {
    const card = node('tg-post');
    const entry = cards.get(place.id);
    const date = detail && loadStamps()[place.id];
    if (entry) {
      const image = new Image(358,165);
      image.alt = entry.copy.illustrationAlt;
      image.addEventListener('error', () => image.remove());
      image.src = entry.illustration;
      card.append(image);
    } else if (pendingMail.has(place.id)) {
      card.append(pendingPost(date));
    }
    const caption = node('tg-caption', '<h3><span></span><small></small></h3><div class="tg-clock">'+icon('clock') + t('現地時刻','Local time') + '<time></time></div>');
    caption.querySelector('span').textContent = place.n;
    caption.querySelector('small').textContent = place.c;
    if (detail) {
      const state = node('tg-state');
      state.textContent = date ? t('✓ 初めて向いた日　', '✓ First visit · ') + date : t('スタンプはまだありません', 'No stamp yet');
      caption.append(state);
    } else {
      caption.append(paragraph('tg-teaser', entry.copy.teaser));
    }
    card.append(caption);
    return card;
  }

  // 地球儀とスタンプ帳で読み込みを共有する。閉じた画面には遅れて届いた結果を反映しない。
  async function loadCards(title) {
    const loading = paragraph('tg-panel tg-check', t('旅先を読み込んでいます…','Loading destinations…'));
    loading.setAttribute('role', 'status');
    panel(title, loading);
    const pending = top();
    if (!catalogRequest) {
      catalogRequest = catalog.load(places, lang).finally(() => { catalogRequest = null; });
    }
    const loaded = await catalogRequest;
    if (top() !== pending) return false;
    removeTop();
    cards = loaded.cards;
    pendingMail = loaded.pending;
    return true;
  }

  async function today() {
    if (root.open) return;
    if (!cards.size && !await loadCards(todayLabel)) return;
    let storage;
    try { storage = window.localStorage; } catch {}
    const selected = catalog.pick(cards, new Date(), storage);
    if (!selected) { showList(); return; }
    const {place} = selected;
    const body = node('tg-panel', '<h3 class="tg-kicker">✦　'+t('今日のおすすめ先','Today’s pick')+'　✦</h3>');
    body.append(postcard(place, false), button(introLabel+icon('next'), () => describe(place), 'tg-primary'));
    const footer = node('tg-footer'), menu = node('tg-menu');
    menu.append(button(icon('search')+t('場所を探す','Find a place'), showList), button(icon('book')+albumLabel, () => showAlbum()));
    footer.append(menu, button(t('地球の裏側を向く','Face the other side of Earth')+icon('next'), () => confirm(otherSide), 'tg-quiet'));
    panel(todayLabel, body, place, footer);
  }
  function fact(card) {
    const box = node('tg-fact', '<h4>✦　'+t('小さな発見','A little discovery')+'</h4>');
    box.append(card.copy.discovery);
    return box;
  }
  function sources(card) {
    const row = node('tg-sources');
    const title = document.createElement('span');
    title.textContent = t('出典　','Source · ') + card.copy.credit;
    row.append(title);
    for (const {url, label} of card.links) {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = label;
      row.append(a);
    }
    return row;
  }
  function describe(place) {
    const body = node('tg-panel tg-detail');
    body.append(postcard(place, true));
    const card = cards.get(place.id);
    if (card) {
      const story = node('tg-story');
      const title = document.createElement('h4');
      title.textContent = t(place.n+'からの絵はがき', 'A postcard from '+place.n);
      story.append(title, card.copy.postcard);
      body.append(story, fact(card), sources(card));
    }
    body.append(button(icon('compass')+t('この場所を向く','Face this place'), () => confirm(place), 'tg-primary'),
      node('tg-hint',t('ここから先で位置情報とコンパスを使います','The next step uses your location and compass.')));
    panel(introLabel, body, place);
  }
  function confirm(place) {
    const err = permissionError();
    if (err) return failed(place, err);
    if (alreadyAllowed()) return begin(place);
    const body = node('tg-panel tg-check', '<h3></h3>');
    body.querySelector('h3').textContent = t(place.n+'の方角を探してみますか？', 'Find the direction of '+place.n+'?');
    body.append(
      node('tg-row', icon('pin')+'<div>'+t('位置情報','Location')+'<small>'+t('今いる場所からの方角と距離を計算します。','To calculate the direction and distance from you.')+'</small></div>'),
      node('tg-row', icon('compass')+'<div>'+t('コンパス','Compass')+'<small>'+t('スマホがどちらを向いているかを調べます。','To check which way your phone is facing.')+'</small></div>'),
      button(t('許可して進む','Continue'), () => { removeTop(); begin(place); }, 'tg-primary'),
      button(t('今は使わない','Not now'), back, 'tg-quiet'));
    panel(t('方角を確かめる','Find the direction'), body);
  }
  async function begin(place) {
    // タップの同期処理で許可を要求。待機画面を離れたら、遅れて返った結果で旅を始めない。
    const pending = node('tg-panel tg-check', '<p role="status">'+t('方角を確かめています…','Checking your direction…')+'</p>');
    pending.append(button(t('やめる','Cancel'), back, 'tg-quiet'));
    panel(todayLabel, pending);
    const request = top();
    request.cancel = cancelPrepare;
    let err;
    try { err = await prepare(); } catch (_) { err = 'unavailable'; }
    if (top() !== request) return;
    request.cancel = null;
    removeTop();
    if (err) return failed(place, err);
    while (screens.length) removeTop();
    root.close();
    enter(place);
  }
  function failed(place, kind) {
    const blocked = kind === 'loc' || kind === 'compass';
    const body = node('tg-panel tg-check', '<h3>'+(kind === 'loc' ? t('位置情報がオフです','Location is off') :
      kind === 'compass' ? t('コンパスが使えません','Compass unavailable') :
      t('現在地を確認できませんでした','Could not find your location'))+'</h3>');
    if (blocked) {
      const details = document.createElement('details');
      details.innerHTML = '<summary>'+t('直し方を見る','How to fix this')+'</summary><p></p>';
      details.querySelector('p').textContent = help(kind);
      body.append(details);
    } else {
      body.append(button(t('もう一度試す','Try again'), () => { removeTop(); confirm(place); }, 'tg-primary'));
    }
    body.append(button(place.antipode ? backLabel : t('紹介に戻る','Back to the place'), back, blocked ? 'tg-primary' : 'tg-quiet'));
    panel(todayLabel, body);
  }
  function celebrate(place, first) {
    const card = cards.get(place.id);
    const body = node('tg-panel tg-check', '<h4>'+t('旅のスタンプ','Travel stamp')+'</h4>');
    const result = node('tg-result');
    if (first && lang === 'ja') result.append(place.n+'のスタンプを', document.createElement('br'), 'もらったよ');
    else result.textContent = first ? 'You got the '+place.n+' stamp!' :
      t('また、'+place.n+'を向けたね', 'You faced '+place.n+' again!');
    body.append(stampImage(card), result, fact(card),
      button(albumLabel+icon('next'), () => showAlbum(place.id), 'tg-primary'), button(closeLabel, close, 'tg-quiet'));
    panel(todayLabel, body);
  }
  setInterval(updateClock, 15000);
  return { today, describe, showList, showAlbum, decorateList, decorateAlbum, close, celebrate,
    other: () => confirm(otherSide), hasCard: place => cards.has(place.id),
    isOpen: () => root.open };
};
