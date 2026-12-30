// 全画面で共有する非公開チャンネル。画面側は on → subscribe → close の組で扱う。
window.createAntipodeRealtime = function (sb, accountReady) {
  // ログイン後のトークン更新は supabase-js が Realtime に渡す。
  let authenticated = false;
  async function ready(active) {
    while (active() && !authenticated) {
      try {
        await accountReady();
        if (!active()) return false;
        const { data } = await sb.auth.getSession();
        if (data?.session) {
          await sb.realtime.setAuth();
          authenticated = true;
          break;
        }
      } catch (_) {}
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
    return active();
  }

  // 同じ名前に入り直すときは、前回の解除を待ってからチャンネルを作る。
  const current = new Map(), removing = new Map();
  function openChannel(name, config) {
    current.get(name)?.close();
    const handlers = [];
    let raw = null, started = false, joined = false, tracked = false;
    const active = () => current.get(name) === channel;
    const channel = {
      get joined() { return joined; },
      on(type, filter, fn) { handlers.push({ type, filter, fn }); },
      async subscribe(status, beforeJoin) {
        if (started || !active()) return;
        started = true;
        try {
          if (!await ready(active)) return;
          if (beforeJoin && !await beforeJoin(active)) return;
          await removing.get(name);
          if (!active()) return;
          raw = sb.channel(name, { config: { ...config, private: true } });
          for (const { type, filter, fn } of handlers) {
            raw.on(type, filter, event => { if (active() && joined) fn(event); });
          }
          raw.subscribe(state => {
            if (!active()) return;
            joined = state === 'SUBSCRIBED';
            if (!joined) tracked = false;
            status(state);
          });
        } catch (_) {
          if (active()) status('CHANNEL_ERROR');
        }
      },
      presenceState() { return raw?.presenceState() || {}; },
      track(payload) {
        if (!joined) return;
        tracked = true;
        return raw.track(payload).catch(() => {});
      },
      untrack() {
        if (!joined || !tracked) return;
        tracked = false;
        return raw.untrack().catch(() => {});
      },
      send(message) {
        if (joined) return raw.send(message).catch(() => {});
      },
      close() {
        if (!active()) return;
        current.delete(name);
        if (!raw) return;
        channel.untrack();
        joined = false;
        const done = sb.removeChannel(raw).catch(() => {}).finally(() => {
          if (removing.get(name) === done) removing.delete(name);
        });
        removing.set(name, done);
      },
    };
    current.set(name, channel);
    return channel;
  }
  return { openChannel };
};
