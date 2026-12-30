// 画面を離れる処理、状態の切り替え、表示、入室処理の順を一か所にまとめる。
window.createAntipodeScenes = function ({ $, leave, activate, resetBackground, enter }) {
  // 外で待つ・相手を探す・世界を向く・練習は同じ丘を使う。
  const view = name => ['outside', 'find', 'travel', 'tutor'].includes(name) ? 'find' : name;

  function show(previous, name) {
    leave(previous, name);
    activate(name, previous);
    const panel = $('bgmPanel');
    if (panel && view(previous) !== view(name)) panel.classList.add('hidden');
    document.body.dataset.scene = name;
    const target = view(name);
    resetBackground(target);
    document.querySelectorAll('.scene').forEach(el => {
      const active = el.id === 'scene-' + target;
      el.classList.toggle('active', active);
      el.inert = !active;   // 背面のボタンにTabで移動させない
    });
    enter(name);
  }
  return { show };
};
