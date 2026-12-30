// 端末のコンパス・位置情報。案内や画面の切り替えは index.html で行う。
window.createAntipodeSensors = function ({ onTilt, onHeading }) {
  const { rad, deg } = window.AntipodeGeo;
  const SMOOTH = 0.12;       // 方角のなめらかさ
  const DECLINATION = -8;    // 磁北と真北のずれ（日本付近）
  let heading = null, sx = 0, sy = 0;

  function screenAngle() {
    if (screen.orientation && typeof screen.orientation.angle === 'number') return screen.orientation.angle;
    return typeof window.orientation === 'number' ? window.orientation : 0;
  }
  function onOrient(e) {
    if (e.beta != null) onTilt(e.beta, e.gamma);
    let h = null;
    if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
    else if ((e.absolute || e.type === 'deviceorientationabsolute') && e.alpha != null) h = (360 - e.alpha) % 360;
    if (h == null) return;
    const r = rad((h + screenAngle() + DECLINATION + 720) % 360);
    if (heading === null) { sx = Math.cos(r); sy = Math.sin(r); }
    else { sx += (Math.cos(r) - sx) * SMOOTH; sy += (Math.sin(r) - sy) * SMOOTH; }
    heading = (deg(Math.atan2(sy, sx)) + 360) % 360;
    onHeading(heading);
  }

  async function askCompass() {
    let compassDenied = false;
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      let denied;
      try { denied = (await DeviceOrientationEvent.requestPermission()) !== 'granted'; }
      catch (_) { denied = true; }
      // スマホで断られたときだけ鍵をかける（パソコンは手動で試せるようにする）
      compassDenied = denied && matchMedia('(pointer: coarse)').matches;
    }
    if (!compassDenied) window.addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', onOrient);
    return compassDenied;
  }

  function observePermission(applyGeo) {
    try { if (navigator.permissions) navigator.permissions.query({ name: 'geolocation' }).then(st => { applyGeo(st.state); st.onchange = () => applyGeo(st.state); }).catch(() => {}); } catch (_) {}
  }
  function canLocate() { return 'geolocation' in navigator; }
  function getPosition(ok, fail) {
    navigator.geolocation.getCurrentPosition(ok, fail, { enableHighAccuracy: false, timeout: 20000, maximumAge: 2 * 60 * 1000 });   // キャッシュは2分まで
  }
  return { askCompass, observePermission, canLocate, getPosition };
};
