export type LatLon = [number, number];

const R = 6371000;

export function distanceMeters(a: LatLon, b: LatLon): number {
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const la1 = (a[0] * Math.PI) / 180;
  const la2 = (b[0] * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function fmtDistance(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: m < 10000 ? 1 : 0 })} km`;
}

/**
 * Reconhece coordenadas digitadas: "-21.53, -42.18", "-21,53 -42,18",
 * "-21.53;-42.18". Aceita a ordem lat/lon (padrão) e inverte se necessário
 * para cair no Brasil.
 */
export function parseCoordinates(input: string): LatLon | null {
  const m = input
    .trim()
    .match(/^(-?\d{1,3}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)$/);
  if (!m) return null;
  const a = parseFloat(m[1].replace(',', '.'));
  const b = parseFloat(m[2].replace(',', '.'));
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  // Formato "-21,53 -42,18" usa vírgula decimal; exige parte decimal para evitar
  // confundir com códigos numéricos.
  if (!/[.,]\d/.test(m[1]) || !/[.,]\d/.test(m[2])) return null;
  let lat = a;
  let lon = b;
  if (Math.abs(lat) > 90 || (lat < -30 && lon > -30)) [lat, lon] = [lon, lat];
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return [lat, lon];
}

export function googleMapsPlace(lat: number, lon: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
}

/**
 * Rota no Google Maps. Sem origem, o Google Maps usa o GPS do aparelho como
 * ponto de partida.
 */
export function googleMapsRoute(dest: LatLon, origin?: LatLon | null): string {
  const o = origin ? `&origin=${origin[0]},${origin[1]}` : '';
  return `https://www.google.com/maps/dir/?api=1${o}&destination=${dest[0]},${dest[1]}&travelmode=driving`;
}

/** Rumo em graus (0 = norte) de a para b. */
export function bearing(a: LatLon, b: LatLon): number {
  const la1 = (a[0] * Math.PI) / 180;
  const la2 = (b[0] * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(la2);
  const x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

const POINTS = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
export function compassName(deg: number): string {
  return POINTS[Math.round(deg / 45) % 8];
}
