'use strict';
// 絵馬の保存先は従来の端末内のキーを維持。同期済みの印がない旧版の絵馬も初回に送る。
window.createEmaSync = function ({ account, key, rpc, storage }) {
  const h = window.Hatsumode;
  const running = new Map();
  const idOf = e => e.year + ':' + e.id;
  const record = ({ id, year, day, animal }) => ({ id, year, day, animal });
  const pending = rows => rows.filter(e => !e.synced);
  let generation = 0;

  // 同じ年・場所なら早い参拝を採用。同日なら先にサーバーへ届いた動物を残す。
  function merge(local, remote) {
    const rows = new Map(local.map(e => [idOf(e),e]));
    for (const r of remote) {
      if (!h.valid(r)) continue;
      const old = rows.get(idOf(r));
      if (!old || old.day >= r.day) rows.set(idOf(r), { ...record(r), synced:true });
    }
    return [...rows.values()].sort((a,b) => b.year - a.year || b.day - a.day);
  }

  async function exchange(user, preview, name, rows, stamp, job) {
    const current = () => generation === stamp && account() === user && key(preview) === name;
    let retried = false;
    while (current()) {
      const outgoing = pending(rows).map(record);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      let remote;
      try {
        remote = await rpc('sync_ema', { p_user_id:user, p_preview:preview, p_entries:outgoing }, controller.signal);
      } catch {
        // 通信中に復帰通知などで未送信分の同期を求められたら、失敗時に一度だけ再送する。
        if (!job.retry || retried || !current()) return false;
        retried = true;
        rows = h.read(storage, name);
        if (!pending(rows).length) return false;
        continue;
      } finally { clearTimeout(timer); }
      job.retry = false;
      if (!current() || !Array.isArray(remote)) return false;
      // 通信中に別の参拝が完了していても、保存済みの新しい絵馬を消さない。
      const latest = h.read(storage, name);
      const merged = merge(latest, remote);
      if (JSON.stringify(merged) !== JSON.stringify(latest)) storage.setItem(name, JSON.stringify(merged));
      const left = pending(merged);
      if (!left.length) return true;
      // 想定外の応答で同じ内容を送り続けない。
      if (left.some(e => outgoing.some(o => idOf(o) === idOf(e) && o.day === e.day))) return false;
      rows = merged;
    }
    return false;
  }

  function run(preview, onlyPending = false) {
    try {
      const name = key(preview);
      const active = running.get(name);
      if (active) {
        if (onlyPending) active.retry = true;
        return active.work;
      }
      const rows = h.read(storage, name);
      if (onlyPending && !pending(rows).length) return Promise.resolve(true);
      const user = account();
      if (!user) return Promise.resolve(false);
      const job = { retry:false };
      job.work = exchange(user, preview, name, rows, generation, job)
        .catch(() => false)
        .finally(() => { if (running.get(name) === job) running.delete(name); });
      running.set(name, job);
      return job.work;
    } catch { return Promise.resolve(false); }
  }
  function cancel() {
    generation++;
    running.clear();
  }
  return { run, cancel };
};
