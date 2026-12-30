// スタンプ帳の表示と同期。場所の記録・通信はアプリ、切手と紹介カードはガイドが担当する。
window.createStampAlbum = function ({ $, guide, places, loadStamps, stampTotal, pullRecords, flag, tr }) {
  // スタンプ帳。通信中に開き直しても、進行中の同期を利用する。
  let stampSyncing = false;
  async function openStamps() {
    renderStamps();
    $('stampModal').classList.remove('hidden');
    if (stampSyncing) return;
    stampSyncing = true;
    try {
      const ok = await pullRecords();
      if (!ok || $('stampModal').classList.contains('hidden')) return;
      const focused = [...$('stampGrid').children].indexOf(document.activeElement);
      renderStamps();
      if (focused >= 0) $('stampGrid').children[focused]?.focus({ preventScroll:true });
    } finally {
      stampSyncing = false;
    }
  }
  function renderStamps() {
    const st = loadStamps(), got = stampTotal(st);
    const countries = new Set(places.filter(c => st[c.id]).map(c => c.cc));
    $('stampSummary').textContent = tr('{0} / {1} の場所、{2} の国と地域を向きました', got, places.length, countries.size);
    const html = [`<div class="stamp special${st.antipode ? ' got' : ''}"><span class="f">🌏</span><span>${tr('地球の裏側')}${st.antipode ? `（${st.antipode.slice(5).replace('-', '/')}）` : ''}</span></div>`];
    places.forEach(c => html.push(`<div data-place-id="${c.id}" class="stamp${st[c.id] ? ' got' : ''}"><span class="f">${flag(c.cc)}</span><span>${c.n}</span></div>`));
    $('stampGrid').innerHTML = html.join('');
    guide?.decorateAlbum();
  }
  if (guide) {
    $('roomStamps').classList.remove('hidden');
    $('roomStamps').addEventListener('click', () => guide.showAlbum());
  }
  $('openStamps').addEventListener('click', () => guide ? guide.showAlbum() : openStamps());
  $('closeStamps').addEventListener('click', () => guide ? guide.close() : $('stampModal').classList.add('hidden'));
  $('stampModal').addEventListener('click', e => { if (!guide && e.target.id === 'stampModal') $('stampModal').classList.add('hidden'); });
  return { open: openStamps };
};
