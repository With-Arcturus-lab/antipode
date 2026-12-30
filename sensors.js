// 端末のコンパス・位置情報。案内や画面の切り替えは index.html で行う。
window.createAntipodeSensors = function ({
  onTilt, onHeading, onManual, onStop, onLocation, onDenied, onUnavailable
}) {
  const { rad, deg } = window.AntipodeGeo;
  const SMOOTH = 0.12;
  const DECLINATION = -8;    // 磁北と真北のずれ（日本付近）
  const orientationEvent = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  const rotation = screen.orientation?.addEventListener ? screen.orientation : window;
  const rotationEvent = rotation === window ? 'orientationchange' : 'change';
  let permission = null, allowed = false, active = false, listening = false;
  let fallback, sx, sy, sampled = false;

  // 端末の向きだけを円周上で平滑化し、画面の回転は遅延なく加える。
  function publish() {
    if (!listening || !sampled) return;
    const angle = screen.orientation?.angle ?? window.orientation ?? 0;
    onHeading((deg(Math.atan2(sy, sx)) + angle + DECLINATION + 720) % 360);
  }
  function onOrient(e) {
    if (!listening) return;
    if (Number.isFinite(e.beta) && Number.isFinite(e.gamma)) onTilt(e.beta, e.gamma);
    let h = e.webkitCompassHeading;
    if (!Number.isFinite(h) || h < 0) {
      if (!(e.absolute || e.type === 'deviceorientationabsolute') || !Number.isFinite(e.alpha)) return;
      h = 360 - e.alpha;
    }
    const r = rad(h);
    if (!sampled) {
      sx = Math.cos(r); sy = Math.sin(r);
      sampled = true;
      clearTimeout(fallback);
    } else {
      sx += (Math.cos(r) - sx) * SMOOTH;
      sy += (Math.sin(r) - sy) * SMOOTH;
    }
    publish();
  }
  function syncCompass() {
    if (listening === (active && allowed)) return;
    listening = active && allowed;
    sampled = false;
    if (listening) {
      window.addEventListener(orientationEvent, onOrient);
      rotation.addEventListener(rotationEvent, publish);
      fallback = setTimeout(onManual, 2500);
    } else {
      window.removeEventListener(orientationEvent, onOrient);
      rotation.removeEventListener(rotationEvent, publish);
      clearTimeout(fallback);
      onStop();
    }
  }
  // iPhone の許可ダイアログはタップから直接開く。復帰時は許可済みの場合だけ再開。
  async function requestCompass() {
    const api = window.DeviceOrientationEvent;
    let granted = true;
    if (typeof api?.requestPermission === 'function') {
      try { granted = await api.requestPermission() === 'granted'; }
      catch (_) { granted = false; }
    }
    allowed = granted || !matchMedia('(pointer: coarse)').matches;
    syncCompass();
    return allowed;
  }
  function askCompass() {
    if (!permission) permission = requestCompass();
    return permission;
  }

  const MINUTE = 60000;
  const MAX_AGE = 15 * MINUTE;
  let here = null, measured = 0, expiry;
  let pending = null, blocked = false, needsGesture = false, locating = false;
  let refresh, retry, retries = 0;
  const current = () => here && Date.now() - measured <= MAX_AGE ? here : null;
  function forget() {
    clearTimeout(expiry);
    if (!here) return;
    here = null; measured = 0;
    onLocation();
  }
  function finish(ok) {
    const req = pending;
    pending = null;
    if (req.watch != null) navigator.geolocation.clearWatch(req.watch);
    req.resolve(ok);
  }
  function cancelLocation() {
    clearTimeout(retry);
    if (pending) finish(false);
  }
  function deny() {
    const notify = !blocked && (pending || locating);
    blocked = true;
    cancelLocation();
    forget();
    if (notify) onDenied();
  }
  function failed(err) {
    if (err?.code === 1) return deny();
    finish(false);
    if (!locating || current()) return;
    if (retries < 3) {
      retries++;
      retry = setTimeout(locate, 5000);
    } else onUnavailable();
  }
  function received(pos) {
    const { latitude, longitude } = pos.coords;
    const now = Date.now(), at = Math.min(now, Number(pos.timestamp) || now);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || now - at > MAX_AGE) return failed();
    if (at < measured) return finish(!!current());
    // 保持・通知する前に約1kmに丸める。鮮度は測位時刻から数える。
    here = { lat: Math.round(latitude * 100) / 100, lon: Math.round(longitude * 100) / 100 };
    measured = at;
    retries = 0;
    clearTimeout(expiry);
    expiry = setTimeout(forget, MAX_AGE - (now - at));
    finish(true);
    onLocation();
  }
  function locate() {
    if (pending) return pending.promise;
    if (blocked || needsGesture) return Promise.resolve(false);
    clearTimeout(retry);
    const req = {};
    req.promise = new Promise(resolve => { req.resolve = resolve; });
    pending = req;
    // 最初の結果で解除する。離脱後、以前の成功や拒否が遅れても採用しない。
    const ok = pos => { if (pending === req) received(pos); };
    const fail = err => { if (pending === req) failed(err); };
    const opts = { enableHighAccuracy: false, timeout: 20000, maximumAge: 2 * MINUTE };
    try {
      const geo = navigator.geolocation;
      if (geo?.watchPosition && geo.clearWatch) {
        req.watch = geo.watchPosition(ok, fail, opts);
        if (pending !== req) geo.clearWatch(req.watch);
      } else if (geo?.getCurrentPosition) geo.getCurrentPosition(ok, fail, opts);
      else fail();
    } catch (_) { fail(); }
    return req.promise;
  }
  function beginLocation() {
    needsGesture = false;
    retries = 0;
    if (here && Date.now() - measured > 10 * MINUTE) forget();
    return locate();
  }
  function refreshLocation() {
    if (!here || Date.now() - measured > 5 * MINUTE) locate();
  }
  // 画面を離れても許可の取り消しは反映する。許可状態の確認自体は測位しない。
  async function observePermission() {
    try {
      const status = await navigator.permissions.query({ name: 'geolocation' });
      if (status.state === 'denied') deny();
      status.onchange = () => {
        if (status.state === 'denied') return deny();
        const resume = blocked || needsGesture;
        blocked = false;
        // 設定で「毎回確認」に戻ったら、次の操作まで自動で聞き直さない。
        needsGesture = status.state === 'prompt';
        if (needsGesture) { cancelLocation(); forget(); }
        else if (resume && locating) locate();
      };
    } catch (_) {}  // Permissions API 非対応の場合は測位結果で判断
  }
  observePermission();

  function setActive(compass, location, periodic = location) {
    active = compass;
    syncCompass();
    const starting = location && !locating;
    locating = location;
    if (!location) cancelLocation();
    else if (starting && (periodic || !current())) refreshLocation();
    if (location && periodic) {
      if (refresh == null) refresh = setInterval(refreshLocation, MINUTE);
    } else {
      clearInterval(refresh);
      refresh = null;
    }
  }
  return {
    askCompass, beginLocation, cancelLocation, current, setActive,
    get compassAllowed() { return allowed; },
    get pendingLocation() { return pending?.promise; },
    get blocked() { return blocked; }
  };
};
