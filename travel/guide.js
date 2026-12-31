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
  const shareLabel = t('Xでシェア', 'Share on X');
  const introLabel = t('場所を知る', 'Explore this place');
  const pendingLabel = t('お便り準備中', 'Postcard in preparation');
  const readyLabel = t('絵はがきあり', 'Postcard available');
  const pixel = name => '<span class="tg-pixel tg-' + name + '" aria-hidden="true"></span>';
  const book = pixel('album'), stamp = pixel('scenic'), letter = pixel('envelope'), postbox = pixel('postbox');
  const collectedLabel = t('取得済み', 'Collected');
  function pendingPost(date) {
    const box = node('tg-pending', '<div class="tg-night" aria-hidden="true">'+letter+'</div>');
    box.append(paragraph('tg-mail-title', pendingLabel));
    box.append(paragraph('tg-mail-note', date
      ? t('初めて向いた日は記録済みです。\n切手ができたらスタンプ帳に届きます。', 'When the stamp arrives, it will appear with your first visit date.')
      : t('今ここを向くと、記録が残ります。\n切手ができたらスタンプ帳に届きます。', 'Face this place now and the stamp will appear in your book when it arrives.')));
    return box;
  }
  const icons = {
    share: '<path d="M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2"/>',
    back: '<path d="m15 5-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
    next: '<path d="m9 5 7 7-7 7"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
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
    const {el, downloadUrl} = screens.pop();
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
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
  // 絵はがきの公開状況と、向いた記録は別々に表示する。
  const listKey = node('tg-mail-key tg-legend',
    '<span>'+stamp+readyLabel+'</span><span>'+letter+t('準備中','In preparation')+'</span><span>'+postbox+collectedLabel+'</span>');
  byId('travelList').before(listKey);
  const albumKey = node('tg-mail-key tg-legend',
    '<span>'+stamp+t('未取得','Not collected')+'</span><span>'+letter+pendingLabel+'</span>');
  byId('stampGrid').before(albumKey);
  const complete = node('tg-complete', pixel('trophy')+t('全旅先コンプリート！','All destinations collected!'));
  byId('stampSummary').before(complete);
  function decorateList(stamps) {
    listKey.hidden = !cards.size && !pendingMail.size;
    list.querySelectorAll('.trow').forEach(row => {
      const id = row.dataset.id;
      const mark = row.querySelector('.st');
      const status = cards.has(id) ? readyLabel : pendingMail.has(id) ? pendingLabel : '';
      const got = !!stamps[id];
      if (!status && !got) return;
      mark.innerHTML = (got ? postbox : '') + (cards.has(id) ? stamp : status ? letter : '');
      mark.setAttribute('role', 'img');
      mark.setAttribute('aria-label', [status, got && collectedLabel].filter(Boolean).join(t('、', ', ')));
    });
  }
  // スタンプ帳だけは取得済みなら切手から開く。未取得の絵柄は読み込まない。
  function decorateAlbum(gotCount) {
    complete.hidden = !places.length || gotCount !== places.length;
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
        b.prepend(waiting ? node('tg-waiting', letter) : node('tg-stamp-outline', stamp));
      }
      const status = waiting ? pendingLabel : card ? readyLabel : '';
      const action = got ? collectedLabel : t('未取得', 'Not collected');
      b.setAttribute('aria-label', [place.n, status, action].filter(Boolean).join(t('、', ', ')));
      cell.replaceWith(b);
    });
    albumKey.firstElementChild.hidden = !album.querySelector('.tg-stamp-outline');
    albumKey.lastElementChild.hidden = !pendingMail.size;
    albumKey.hidden = albumKey.firstElementChild.hidden && albumKey.lastElementChild.hidden;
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
  function shareButton(image, name, path) {
    const action = button(icon('share') + shareLabel, () => previewShare(image, name, path), 'tg-share');
    action.disabled = true;
    image.addEventListener('load', () => { action.disabled = false; });
    image.addEventListener('error', () => action.remove());
    return action;
  }
  const illustrationCredit = 'Illustrated with AI';
  // プレビュー・保存・端末共有は同じPNG。切手は原寸で描き、下の余白に制作表記を入れる。
  function drawShareCard(canvas, image) {
    canvas.width = canvas.height = 640;
    const center = canvas.width / 2;
    const ctx = canvas.getContext('2d');
    const night = ctx.createLinearGradient(0, 0, 0, canvas.height);
    night.addColorStop(0, '#253e61');
    night.addColorStop(1, '#0b1429');
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, center - 256, 18, 512, 512);
    ctx.save();
    ctx.translate(center, 564);
    ctx.fillStyle = '#f6e7c8';
    ctx.font = 'bold 42px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Antipode', 0, 14, 228);
    ctx.fillStyle = '#f4c775';
    for (const x of [-136, 136]) {
      ctx.fillRect(x-2, -10, 4, 20);
      ctx.fillRect(x-10, -2, 20, 4);
      ctx.fillRect(x-5, -5, 10, 10);
    }
    ctx.fillRect(-240, -1, 82, 2);
    ctx.fillRect(158, -1, 82, 2);
    ctx.fillStyle = '#c4b79e';
    ctx.font = 'italic 24px Georgia, "Times New Roman", serif';
    ctx.fillText(illustrationCredit, 0, 49);
    ctx.restore();
  }
  function shareTerms() {
    const terms = document.createElement('details');
    terms.className = 'tg-share-terms';
    const summary = document.createElement('summary');
    summary.textContent = t('切手のシェア条件', 'Stamp sharing terms');
    const permission = document.createElement('p');
    permission.textContent = t(
      'この画面で作った画像は、下部の「Antipode」と「' + illustrationCredit + '」（AIを使って制作）を残して、ご自身の旅の記録としてXに投稿できます。',
      'You may post this image on X as a personal travel memory. Keep “Antipode” and “' + illustrationCredit + '” visible.'
    );
    const scope = document.createElement('p');
    scope.textContent = t(
      '投稿に必要な範囲で、Xの利用規約に定める画像の利用をXに許諾できます。画像の販売、広告への利用、他のアプリへの転用は対象外です。',
      'You may grant X the license required by its terms for that post. This permission excludes sales, advertising and reuse in other apps.'
    );
    terms.append(summary, permission, scope);
    return terms;
  }
  function previewShare(image, name, path) {
    const cards = window.AntipodeCards;
    const key = cards?.stamp(path);
    // 切手の絵と公開の旅先名だけを使う。取得日や現在のURL（招待情報など）は渡さない。
    const text = t(
      '今日は'+name+'の方角を向いて、小さな旅をしてきました。🌏\n\n旅の切手を1枚コレクション。\n\n#Antipode #世界を向く',
      'Today, I faced the direction of '+name+' and took a little journey. 🌏\n\nOne more stamp for my collection.\n\n#Antipode #FaceTheWorld'
    );
    const body = node('tg-panel tg-check tg-preview');
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', image.alt + ' · Antipode · ' + t('AIを使って制作', illustrationCredit));
    const status = paragraph('tg-hint', t('切手を準備しています…', 'Preparing your stamp…'));
    status.setAttribute('role', 'status');
    if (key) body.append(cards.preview(key, image.alt + ' · Antipode · Illustrated with AI', t('画像を拡大（新しいタブ）','Enlarge image in new tab')));
    else body.append(canvas);
    body.append(paragraph('tg-message', text), shareTerms(), status);
    panel(shareLabel, body);
    const screen = top();
    const failed = () => {
      status.textContent = t('切手を準備できませんでした。戻ってもう一度お試しください。', 'Could not prepare the stamp. Go back and try again.');
    };
    try {
      drawShareCard(canvas, image);
      canvas.toBlob(blob => {
        if (top() !== screen) return;
        if (!blob) return failed();
        addShareActions(body, screen, status, blob, name, text, key);
      }, 'image/png');
    } catch { failed(); }
  }
  function addShareActions(body, screen, status, blob, name, text, key) {
    const filename = 'Antipode-'+name+'.png';
    const save = document.createElement('a');
    screen.downloadUrl = URL.createObjectURL(blob);
    save.href = screen.downloadUrl;
    save.download = filename;
    save.textContent = t('切手を保存', 'Save stamp');
    const sharing = window.AntipodeCards;
    const links = node('tg-share-links');
    links.append(save);
    body.append(links);
    let primary = save;
    if (key) {
      const compose = document.createElement('a');
      compose.href = sharing.intent(text, key);
      compose.target = '_blank';
      compose.rel = 'noopener noreferrer';
      compose.className = 'tg-primary';
      compose.textContent = t('Xの投稿画面を開く', 'Open X composer');
      status.before(compose);
      primary = compose;
      status.textContent = t('投稿文に切手のリンクが付きます。カードの表示はXによって異なります。', 'The post includes a stamp link. Card display depends on X.');
    } else {
      status.textContent = t('切手を保存してXで添付してね。', 'Save the stamp and attach it on X.');
    }
    const share = sharing?.deviceShare(blob, filename, text);
    if (share) {
      const native = button(t('画像と文を共有', 'Share image and text'), async () => {
        native.disabled = true;
        try { await share(); }
        catch (error) {
          if (error.name !== 'AbortError') status.textContent = t('切手を保存してXで添付してね。', 'Save the stamp and attach it on X.');
        } finally { native.disabled = false; }
      }, 'tg-share');
      links.append(native);
    }
    if (document.activeElement === screen.el) {
      primary.focus({preventScroll:true});
      primary.scrollIntoView({block:'nearest'});
    }
  }
  // 消印は詳細画面だけに重ねる。シェア用の画像・文には取得日を渡さない。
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
    const name = document.createElement('h3');
    name.textContent = place.n;
    const country = document.createElement('small');
    country.textContent = place.c;
    name.append(country);
    body.append(frame, name, paragraph('tg-collected', t('初めて向いた日　','First visit · ') + date));
    if (card) {
      const image = stampImage(card);
      image.addEventListener('error', showFlag);
      frame.append(image);
      if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        frame.classList.add('tg-stamped');
        frame.append(postmark(date));
      }
      body.append(fact(card), shareButton(image, place.n, card.stamp));
    } else {
      showFlag();
      if (pendingMail.has(place.id)) body.append(node('tg-mail-key tg-mail-status', letter + pendingLabel));
    }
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
    menu.append(button(icon('search')+t('場所を探す','Find a place'), showList), button(book+albumLabel, () => showAlbum()));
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
    const image = stampImage(card);
    body.append(image, result, fact(card), shareButton(image, place.n, card.stamp),
      button(book+albumLabel+icon('next'), () => showAlbum(place.id), 'tg-primary'), button(closeLabel, close, 'tg-quiet'));
    panel(todayLabel, body);
  }
  setInterval(updateClock, 15000);
  return { today, describe, showList, showAlbum, decorateList, decorateAlbum, close, celebrate,
    other: () => confirm(otherSide), hasCard: place => cards.has(place.id),
    isOpen: () => root.open };
};
