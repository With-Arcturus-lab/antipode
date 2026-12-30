// 一覧を開く・詳細へ進む・戻る・閉じるたびに、ひとつ前の画面の通信を無効にする。
// サーバーに送った変更自体は取り消さず、一覧・確認時刻と画面への反映だけを制御する。
window.createFamilyMenuRequests = function ({ rpc, loadRooms = () => rpc('my_families'), setRooms, showList, loadFailed, saved, saveFailed }) {
  let revision = 0;
  function leaveView() { revision++; }

  async function run({ request, refresh = false, success, failure, refreshFailed = failure }) {
    const current = revision;
    let result;
    if (request) {
      try { result = await request(); }
      catch (_) { if (current === revision) failure(); return; }
      if (current !== revision) return;
      if (result === false || result === null || result?.ok === false) {
        failure(result?.reason);
        return;
      }
    }
    if (refresh) {
      let rooms;
      try { rooms = await loadRooms(); }
      catch (_) { if (current === revision) refreshFailed(); return; }
      if (current !== revision) return;
      setRooms(rooms);
    }
    success(result);
  }

  function open() {
    leaveView();
    return run({ refresh: true, success: showList, failure: loadFailed });
  }

  function saveNick(room, nick) {
    return run({
      request: () => rpc('set_family_nick', { room, nick }),
      refresh: true, success: saved, failure: saveFailed,
    });
  }

  return { open, saveNick, leaveView, run };
};
