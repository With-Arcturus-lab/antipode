// スタンプ帳の表示と同期。場所の記録・通信はアプリ、切手と紹介カードはガイドが担当する。
window.createStampAlbum = function ({ $, guide, places, loadStamps, stampTotal, pullRecords, flag, tr }) {
  const modal = $('stampModal'), grid = $('stampGrid');
  let syncing = false, needsRefresh = false;

  // 切手の詳細を見ている間は描き直さない。戻ったときのフォーカスは場所IDで引き継ぐ。
  function resume(focused) {
    if (!needsRefresh) return focused;
    const id = focused?.dataset?.placeId;
    renderStamps();
    return id ? [...grid.children].find(cell => cell.dataset.placeId === id) : focused;
  }

  async function openStamps() {
    renderStamps();
    modal.classList.remove('hidden');
    if (syncing) return;
    syncing = true;
    let ok;
    try {
      ok = await pullRecords();
    } catch (_) {
      return;   // 保存済みの表示を保ち、次に開いたときに再試行
    } finally {
      syncing = false;
    }
    if (!ok) return;
    needsRefresh = true;
    if (modal.classList.contains('hidden')) return;
    const focused = grid.contains(document.activeElement) ? document.activeElement : null;
    const scroll = grid.scrollTop;
    const current = resume(focused);
    grid.scrollTop = scroll;
    current?.focus({ preventScroll: true });
  }

  function renderStamps() {
    needsRefresh = false;
    const st = loadStamps(), got = stampTotal(st);
    const countries = new Set(places.filter(c => st[c.id]).map(c => c.cc));
    $('stampSummary').textContent = tr('{0} / {1} の場所、{2} の国と地域を向きました', got, places.length, countries.size);
    const html = [`<div class="stamp special${st.antipode ? ' got' : ''}"><span class="f">🌏</span><span>${tr('地球の裏側')}${st.antipode ? `（${st.antipode.slice(5).replace('-', '/')}）` : ''}</span></div>`];
    places.forEach(c => html.push(`<div data-place-id="${c.id}" class="stamp${st[c.id] ? ' got' : ''}"><span class="f">${flag(c.cc)}</span><span>${c.n}</span></div>`));
    grid.innerHTML = html.join('');
    guide?.decorateAlbum(got);
  }
  if (guide) {
    $('roomStamps').classList.remove('hidden');
    $('roomStamps').addEventListener('click', () => guide.showAlbum());
  }
  $('openStamps').addEventListener('click', () => guide ? guide.showAlbum() : openStamps());
  $('closeStamps').addEventListener('click', () => guide ? guide.close() : modal.classList.add('hidden'));
  modal.addEventListener('click', e => { if (!guide && e.target === modal) modal.classList.add('hidden'); });
  return { open: openStamps, resume };
};
