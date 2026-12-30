// 緯度・経度は { lat, lon }（度）。画面やセンサーの状態を参照しない。
window.AntipodeGeo = (() => {
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;

  // 出発地点から見た初期方位。北を0°として時計回りに [0, 360)。
  function bearing(a, b) {
    const p1 = rad(a.lat), p2 = rad(b.lat), dl = rad(b.lon - a.lon);
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (deg(Math.atan2(y, x)) + 360) % 360;
  }

  // 球面上の距離（km）。丸めは表示側で行う。
  function distance(a, b) {
    const p1 = rad(a.lat), p2 = rad(b.lat);
    const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }

  const NEAR_KM = 2;         // これより近い相手は、位置ではなく「おたがいの向き」で向かい合う
  // 相手のいる方角。とても近い人は位置からは方角が出せないので、
  // 「相手が向いている方角の、ちょうど反対」を相手の方角とみなす（向かい合うと、二人のスマホは反対を向くから）
  function partnerBearing(mine, p) {
    if (distance(mine, p) < NEAR_KM) return typeof p.h === 'number' ? (p.h + 180) % 360 : null;
    return bearing(mine, p);
  }

  return { rad, deg, bearing, distance, partnerBearing, NEAR_KM };
})();
