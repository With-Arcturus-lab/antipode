// どの画面でも、同じログインを使って非公開チャンネルに参加する。
window.createAntipodeRealtime = function (sb, accountReady) {
  function openChannel(name, config) { return sb.channel(name, { config: Object.assign({}, config, { private: true }) }); }
  // 非公開のチャンネルには、ログインしてから入る（ログインの準備ができるまで待つ）
  //  一度ログインを確かめたら、あとは確かめ直さない（トークンの更新は supabase-js が Realtime に渡す。毎回確かめると、ほかのタブとの順番待ちで遅くなる）
  let rtOK = false;
  async function rtAuth() {
    if (rtOK) return true;
    for (;;) {
      try { await accountReady(); } catch (_) {}
      try {
        const { data } = await sb.auth.getSession();
        if (data && data.session) { try { await sb.realtime.setAuth(); } catch (_) {} rtOK = true; return true; }
      } catch (_) {}
      await new Promise(r => setTimeout(r, 1500));
    }
  }

  return { openChannel, rtAuth };
};
