// Globe en projection orthographique : points des terres, graticule, centres des pays.
import { COUNTRY_CENTERS, LAND_ROWS, LAND_STEP } from './globeData';

export interface LonLat {
  lon: number;
  lat: number;
}

/** Points des terres (une maille de LAND_STEP degres). */
export const LAND: LonLat[] = LAND_ROWS.split('|').flatMap((row, i) => {
  const lat = 90 - LAND_STEP / 2 - i * LAND_STEP;
  const shift = i % 2 ? LAND_STEP / 2 : 0;
  return row
    ? row.split(',').flatMap((run) => {
        const [start = '0', length = '0'] = run.split('.');
        const a = parseInt(start, 36);
        return Array.from({ length: parseInt(length, 36) }, (_, k) => ({
          lat,
          lon: -180 + shift + (a + k) * LAND_STEP,
        }));
      })
    : [];
});

/** Centre de chaque pays (code ISO alpha-2 en majuscules). */
export const CENTERS: Record<string, LonLat> = Object.fromEntries(
  COUNTRY_CENTERS.split(';').flatMap((entry) => {
    const match = /^([A-Z]{2})(-?\d+):(-?\d+)$/.exec(entry);
    return match ? [[match[1], { lat: Number(match[2]), lon: Number(match[3]) }]] : [];
  }),
);

const RAD = Math.PI / 180;

/**
 * Projection orthographique centree sur `view` : `z` > 0 sur la face visible (1 au centre, 0 sur le bord).
 * `x`, `y` en unites du rayon (y vers le bas).
 */
export function project(p: LonLat, view: LonLat): { x: number; y: number; z: number } {
  const lat = p.lat * RAD;
  const lat0 = view.lat * RAD;
  const dLon = (p.lon - view.lon) * RAD;
  const cosLat = Math.cos(lat);
  return {
    x: cosLat * Math.sin(dLon),
    y: -(Math.cos(lat0) * Math.sin(lat) - Math.sin(lat0) * cosLat * Math.cos(dLon)),
    z: Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * cosLat * Math.cos(dLon),
  };
}

/** Graticule (meridiens et paralleles tous les 30°) : chemin SVG de la face visible. */
export function graticule(view: LonLat, cx: number, cy: number, r: number): string {
  const lines: LonLat[][] = [];
  for (let lon = -180; lon < 180; lon += 30)
    lines.push(Array.from({ length: 61 }, (_, i) => ({ lon, lat: -90 + i * 3 })));
  for (let lat = -60; lat <= 60; lat += 30)
    lines.push(Array.from({ length: 121 }, (_, i) => ({ lat, lon: -180 + i * 3 })));
  let d = '';
  for (const line of lines) {
    let pen = false;
    for (const p of line) {
      const q = project(p, view);
      if (q.z < 0) {
        pen = false;
        continue;
      }
      d += `${pen ? 'L' : 'M'}${(cx + q.x * r).toFixed(1)},${(cy + q.y * r).toFixed(1)}`;
      pen = true;
    }
  }
  return d;
}

/** Points des terres de la face visible, en deux chemins (coeur et bord, plus discret). */
export function landPaths(view: LonLat, cx: number, cy: number, r: number): { front: string; rim: string } {
  let front = '';
  let rim = '';
  for (const p of LAND) {
    const q = project(p, view);
    if (q.z <= 0.02) continue;
    const seg = `M${(cx + q.x * r).toFixed(1)},${(cy + q.y * r).toFixed(1)}h0`;
    if (q.z > 0.35) front += seg;
    else rim += seg;
  }
  return { front, rim };
}

/** Moyenne ponderee de positions (centre du globe), sur la sphere. */
export function weightedCenter(points: { at: LonLat; weight: number }[], fallback: LonLat): LonLat {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const { at, weight } of points) {
    const lat = at.lat * RAD;
    const lon = at.lon * RAD;
    x += weight * Math.cos(lat) * Math.cos(lon);
    y += weight * Math.cos(lat) * Math.sin(lon);
    z += weight * Math.sin(lat);
  }
  const norm = Math.hypot(x, y, z);
  if (!norm) return fallback;
  // le globe ne s'incline pas au-dela de 50° : les poles restent lisibles
  const lat = Math.max(-50, Math.min(50, Math.asin(z / norm) / RAD));
  return { lat, lon: Math.atan2(y, x) / RAD };
}
