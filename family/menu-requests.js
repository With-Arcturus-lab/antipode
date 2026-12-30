// 一覧を開く・詳細へ進む・戻る・閉じるたびに、ひとつ前の画面の通信を無効にする。
// サーバーに送った変更自体は取り消さず、一覧・確認時刻と画面への反映だけを制御する。
window.createFamilyMenuRequests = function ({ rpc, loadRooms = () => rpc('my_families'), setRooms, getRoom, showList, loadFailed, saved, saveFailed }) {
  let revision = 0;
  function leaveView() { revision++; }

  // 再発行は画面を離れても続く。完了した結果を保持するのは並行した一覧取得だけ。
  const resets = new Map();
  // 今の一覧にある部屋だけを確認する。開き直した後の別の一覧とは共有しない。
  const confirmations = new WeakMap();
  function pendingInvite(id) { return resets.get(id)?.request || confirmations.get(getRoom(id)); }
  function resetInvite(room) {
    const id = room.id;
    if (resets.has(id)) return pendingInvite(id);
    const reset = { previous: room.code };
    resets.set(id, reset);
    reset.request = issueCode(id, reset);
    return reset.request;
  }

  async function withTimeout(request) {
    const controller = new AbortController();
    let timer;
    try {
      const timeout = new Promise(resolve => {
        timer = setTimeout(() => { resolve(null); controller.abort(); }, 15000);
      });
      return await Promise.race([request(controller.signal), timeout]);
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function issueCode(id, reset) {
    const code = await withTimeout(signal => rpc('reset_family_code', { room: id }, signal));
    reset.code = typeof code === 'string' && code ? code : null;
    resets.delete(id);
    const cached = getRoom(id);
    return cached ? reconcileInvite(cached, reset) : reset.code;
  }

  function reconcileInvite(room, reset) {
    // 再発行失敗時は旧URLを隠す。変更前・変更後と一致する一覧なら再取得は不要。
    if (!reset.code || room.code === reset.previous || room.code === reset.code) {
      room.code = reset.code;
      return reset.code;
    }
    // 第三のコードは別端末が先に発行した可能性も、後から発行した可能性もある。
    // 再発行後の読み取りで招待コードだけを確認し、一覧・確認時刻には触れない。
    room.code = null;
    const check = withTimeout(async signal => {
      const rooms = await loadRooms(signal);
      return rooms.find(r => r.id === room.id)?.code;
    }).then(code => {
      if (getRoom(room.id) === room && typeof code === 'string' && code) room.code = code;
      return room.code;
    }).finally(() => confirmations.delete(room));
    confirmations.set(room, check);
    return check;
  }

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
      const concurrent = new Map(resets);
      let rooms;
      try { rooms = await loadRooms(); }
      catch (_) { if (current === revision) refreshFailed(); return; }
      if (current !== revision) return;
      // 一覧が後着した場合も、再発行が後着した場合と同じ基準で確認する。
      for (const room of rooms) {
        const reset = concurrent.get(room.id);
        if (reset && reset.code !== undefined) reconcileInvite(room, reset);
      }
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

  return { open, saveNick, leaveView, run, pendingInvite, resetInvite };
};
