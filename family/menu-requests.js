// とっておきの部屋の一覧と呼び名の保存。入室中の接続確認とは独立して扱う。
window.createFamilyMenuRequests = function ({ rpc, setRooms, showList, loadFailed, saved, saveFailed }) {
  // 同じ部屋・同じ画面に戻っても、移動前に始めた通信の結果は反映しない。
  let revision = 0;
  function leaveView() { revision++; }

  async function open() {
    const current = ++revision;
    let rooms;
    try {
      rooms = await rpc('my_families');
    } catch (_) {
      if (current === revision) loadFailed();
      return;
    }
    if (current !== revision) return;
    setRooms(rooms);
    showList();
  }

  async function saveNick(room, nick) {
    const current = revision;
    let rooms;
    try {
      await rpc('set_family_nick', { room, nick });
      if (current !== revision) return;
      rooms = await rpc('my_families');
    } catch (_) {
      if (current === revision) saveFailed();
      return;
    }
    if (current !== revision) return;
    setRooms(rooms);
    saved();
  }

  return { open, saveNick, leaveView };
};
