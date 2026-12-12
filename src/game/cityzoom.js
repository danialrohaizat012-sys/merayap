// Continuous street-to-region zoom. The far end fits the complete district bounds
// on both portrait phones and desktop, independent of the player's position.
export const CITY_ZOOM_MIN = .6;
export const CITY_STREET_MAX = 1.7;
export const CITY_ZOOM_MAX = 16;
export const MAP_FOV = 50;
export const clampZoom = z => Math.max(CITY_ZOOM_MIN, Math.min(CITY_ZOOM_MAX, z));
export const pinchZoom = (startZoom, startDistance, distance) =>
  clampZoom(startZoom * Math.max(12, startDistance) / Math.max(12, distance));
const clamp01 = n => Math.max(0, Math.min(1, n));
export function overviewPose(zoom, aspect, bounds, player) {
  const t = clamp01(Math.log(zoom / CITY_STREET_MAX) / Math.log(CITY_ZOOM_MAX / CITY_STREET_MAX));
  const w = bounds.x1 - bounds.x0, h = bounds.z1 - bounds.z0;
  const tan = Math.tan(MAP_FOV * Math.PI / 360);
  const fit = 1.2 * Math.max(h / 2, w / (2 * Math.max(.15, aspect))) / tan;
  const blend = t * t * (3 - 2 * t);
  const x = player.x + ((bounds.x0 + bounds.x1) / 2 - player.x) * blend;
  const z = player.z + ((bounds.z0 + bounds.z1) / 2 - player.z) * blend;
  const altitude = 72 + (fit - 72) * Math.pow(t, 1.55);
  // North is up. The slight oblique offset fades to nearly vertical at full view.
  return { x, z, altitude, rear: Math.max(.6, altitude * .27 * (1 - t)) };
}
