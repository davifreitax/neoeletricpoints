// Uso offline do IEM.
//
// O mapa vetorial passa por um protocolo próprio do MapLibre ("iem://"), que
// procura cada tile, fonte e sprite primeiro no armazenamento do aparelho
// (Cache API) e só depois na internet. Tiles baixados por base ficam no cache
// "pacote" e não expiram; tiles vistos navegando vão para um cache de
// passagem, com tamanho limitado.

import type { PointInfo } from './types';

export const CACHE_PACK = 'iem-tiles-pacote';
export const CACHE_RUNTIME = 'iem-tiles-navegacao';
export const CACHE_META = 'iem-mapa-estilos';
export const CACHE_DATA = 'iem-dados';
const RUNTIME_LIMIT = 4000;
const PROTOCOL = 'iem';

const hasCaches = () => typeof caches !== 'undefined';

/** Chave do tile sem a versão do OpenFreeMap: tiles antigos continuam valendo offline. */
function tileKey(url: string): string | null {
  const m = url.match(/\/planet\/[^/]+\/(\d+)\/(\d+)\/(\d+)\.pbf/);
  return m ? `https://iem.offline/tiles/${m[1]}/${m[2]}/${m[3]}.pbf` : null;
}

async function fromCaches(key: string, names: string[]): Promise<Response | undefined> {
  if (!hasCaches()) return undefined;
  for (const n of names) {
    const c = await caches.open(n);
    const r = await c.match(key);
    if (r) return r;
  }
  return undefined;
}

let runtimeWrites = 0;
async function trimRuntime() {
  const c = await caches.open(CACHE_RUNTIME);
  const keys = await c.keys();
  const excess = keys.length - RUNTIME_LIMIT;
  for (let i = 0; i < excess; i++) await c.delete(keys[i]);
}

/**
 * Busca com cache. "network-first" para estilos (mudam de versão);
 * "cache-first" para tiles, fontes e sprites (não mudam).
 */
export async function cachedFetch(
  url: string,
  opts: { strategy: 'network-first' | 'cache-first'; cache: string; key?: string; signal?: AbortSignal }
): Promise<Response> {
  const key = opts.key ?? url;
  const lookIn = opts.cache === CACHE_RUNTIME ? [CACHE_PACK, CACHE_RUNTIME] : [opts.cache];
  if (opts.strategy === 'cache-first') {
    const hit = await fromCaches(key, lookIn);
    if (hit) return hit;
  }
  try {
    const res = await fetch(url, { signal: opts.signal });
    if (res.ok && hasCaches()) {
      const c = await caches.open(opts.cache);
      await c.put(key, res.clone());
      if (opts.cache === CACHE_RUNTIME && ++runtimeWrites % 200 === 0) trimRuntime().catch(() => {});
    }
    if (res.ok || opts.strategy === 'cache-first') return res;
    throw new Error(`HTTP ${res.status}`);
  } catch (e) {
    if (opts.strategy === 'network-first') {
      const hit = await fromCaches(key, lookIn);
      if (hit) return hit;
    }
    throw e;
  }
}

// ---------------------------------------------------------------------------
// Protocolo do MapLibre
// ---------------------------------------------------------------------------
let protocolReady = false;

export async function registerMapProtocol() {
  if (protocolReady) return;
  const { addProtocol } = await import('maplibre-gl');
  addProtocol(PROTOCOL, async (params, abort) => {
    const url = params.url.replace(`${PROTOCOL}://`, 'https://');
    const tk = tileKey(url);
    try {
      const res = await cachedFetch(url, {
        strategy: 'cache-first',
        cache: tk ? CACHE_RUNTIME : CACHE_META,
        key: tk ?? url,
        signal: abort.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (params.type === 'json') return { data: await res.json() };
      if (params.type === 'string') return { data: await res.text() };
      return { data: await res.arrayBuffer() };
    } catch (e) {
      // Sem internet e sem cópia salva: tile vazio, o mapa segue funcionando
      if (tk) return { data: new ArrayBuffer(0) };
      throw e;
    }
  });
  protocolReady = true;
}

export function toProtocol(url: string): string {
  return url.replace(/^https:\/\//, `${PROTOCOL}://`);
}

// ---------------------------------------------------------------------------
// Pacotes offline por base
// ---------------------------------------------------------------------------
export interface OfflinePack {
  slug: string;
  name: string;
  tiles: number;
  bytes: number;
  savedAt: string;
}

const PACKS_KEY = 'iem:pacotes-offline';

export function readPacks(): Record<string, OfflinePack> {
  try {
    return JSON.parse(localStorage.getItem(PACKS_KEY) || '{}');
  } catch {
    return {};
  }
}

function writePacks(p: Record<string, OfflinePack>) {
  try {
    localStorage.setItem(PACKS_KEY, JSON.stringify(p));
  } catch {
    // armazenamento indisponível
  }
}

function lon2x(lon: number, z: number) {
  return Math.floor(((lon + 180) / 360) * 2 ** z);
}
function lat2y(lat: number, z: number) {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
}

/**
 * Lista os tiles de uma base: área inteira até o zoom 12 e, nos zooms 13 e 14,
 * só os blocos com ativos (e seus vizinhos). Isso corta o download pela metade
 * ou mais nas áreas rurais.
 */
export function tilesForPoints(points: PointInfo[], minZ = 8, maxZ = 14): [number, number, number][] {
  if (!points.length) return [];
  let s = 90,
    w = 180,
    n = -90,
    e = -180;
  for (const p of points) {
    if (p.lat < s) s = p.lat;
    if (p.lat > n) n = p.lat;
    if (p.lon < w) w = p.lon;
    if (p.lon > e) e = p.lon;
  }
  const pad = 0.02;
  s -= pad;
  n += pad;
  w -= pad;
  e += pad;
  const out: [number, number, number][] = [];
  for (let z = minZ; z <= maxZ; z++) {
    if (z <= 12) {
      for (let x = lon2x(w, z); x <= lon2x(e, z); x++)
        for (let y = lat2y(n, z); y <= lat2y(s, z); y++) out.push([z, x, y]);
    } else {
      const set = new Set<string>();
      for (const p of points) {
        const x = lon2x(p.lon, z);
        const y = lat2y(p.lat, z);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) set.add(`${x + dx}/${y + dy}`);
      }
      for (const k of set) {
        const [x, y] = k.split('/').map(Number);
        out.push([z, x, y]);
      }
    }
  }
  return out;
}

/** Média observada de um tile vetorial do OpenFreeMap nesta região. */
export const AVG_TILE_KB = 45;

interface StyleLike {
  sources: Record<string, { url?: string; tiles?: string[] }>;
  glyphs?: string;
  sprite?: string | { id: string; url: string }[];
  layers: { layout?: Record<string, unknown> }[];
}

function fontStacks(style: StyleLike): string[] {
  const set = new Set<string>();
  const walk = (v: unknown) => {
    if (Array.isArray(v)) {
      if (v.length && v.every((x) => typeof x === 'string') && v.some((x) => /Noto|Sans|Regular|Bold|Italic/.test(x))) {
        set.add(v.join(','));
      } else v.forEach(walk);
    }
  };
  for (const l of style.layers) walk(l.layout?.['text-font']);
  return [...set];
}

export interface PackProgress {
  done: number;
  total: number;
  bytes: number;
  phase: string;
}

/**
 * Baixa tudo o que o mapa precisa para funcionar sem internet numa base:
 * dados dos ativos, rede, estilos, fontes, sprites e tiles.
 */
export async function downloadPack(opts: {
  slug: string;
  name: string;
  points: PointInfo[];
  styleUrls: string[];
  dataUrls: string[];
  onProgress: (p: PackProgress) => void;
  signal: AbortSignal;
}): Promise<OfflinePack> {
  if (!hasCaches()) throw new Error('Este navegador não permite salvar dados para uso offline.');
  try {
    await navigator.storage?.persist?.();
  } catch {
    // o navegador pode recusar; segue assim mesmo
  }

  const meta = await caches.open(CACHE_META);
  const data = await caches.open(CACHE_DATA);
  const pack = await caches.open(CACHE_PACK);
  let bytes = 0;

  // 1. Dados dos ativos e rede da base
  opts.onProgress({ done: 0, total: 1, bytes, phase: 'Salvando os dados dos ativos' });
  for (const u of opts.dataUrls) {
    const r = await fetch(u, { signal: opts.signal });
    if (!r.ok) throw new Error(`Não foi possível baixar ${u.split('/').pop()}.`);
    const blob = await r.clone().blob();
    bytes += blob.size;
    await data.put(u, r);
  }

  // 2. Estilos, TileJSON, fontes e sprites
  opts.onProgress({ done: 0, total: 1, bytes, phase: 'Salvando estilos e fontes do mapa' });
  let tileTemplate: string | null = null;
  const extra = new Set<string>();
  for (const su of opts.styleUrls) {
    const r = await fetch(su, { signal: opts.signal });
    if (!r.ok) throw new Error('O servidor do mapa não respondeu. Tente de novo com internet.');
    const style = (await r.clone().json()) as StyleLike;
    await meta.put(su, r);
    for (const src of Object.values(style.sources)) {
      if (src.url && /openfreemap/.test(src.url)) {
        const tr = await fetch(src.url, { signal: opts.signal });
        if (tr.ok) {
          const tj = (await tr.clone().json()) as { tiles?: string[] };
          await meta.put(src.url, tr);
          if (tj.tiles?.[0]) tileTemplate = tj.tiles[0];
        }
      }
    }
    if (style.glyphs) {
      for (const fs of fontStacks(style)) {
        for (const range of ['0-255', '256-511', '8192-8447']) {
          extra.add(style.glyphs.replace('{fontstack}', fs).replace('{range}', range));
        }
      }
    }
    const sprites = typeof style.sprite === 'string' ? [style.sprite] : (style.sprite ?? []).map((s) => s.url);
    for (const sp of sprites) for (const suf of ['.json', '.png', '@2x.json', '@2x.png']) extra.add(sp + suf);
  }
  await Promise.all(
    [...extra].map(async (u) => {
      try {
        const r = await fetch(u, { signal: opts.signal });
        if (r.ok) await meta.put(u, r);
      } catch {
        // uma fonte que falhe não impede o resto
      }
    })
  );
  if (!tileTemplate) throw new Error('Não foi possível descobrir o endereço dos tiles do mapa.');

  // 3. Tiles
  const list = tilesForPoints(opts.points);
  let done = 0;
  let i = 0;
  const worker = async () => {
    while (i < list.length) {
      if (opts.signal.aborted) throw new DOMException('Cancelado', 'AbortError');
      const [z, x, y] = list[i++];
      const url = tileTemplate!.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y));
      const key = tileKey(url) ?? url;
      if (!(await pack.match(key))) {
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const r = await fetch(url, { signal: opts.signal });
            if (r.ok || r.status === 404) {
              const buf = r.ok ? await r.arrayBuffer() : new ArrayBuffer(0);
              bytes += buf.byteLength;
              await pack.put(key, new Response(buf, { headers: { 'Content-Type': 'application/x-protobuf' } }));
              break;
            }
          } catch (e) {
            if (opts.signal.aborted) throw e;
          }
          await new Promise((res) => setTimeout(res, 600 * (attempt + 1)));
        }
      }
      done++;
      if (done % 10 === 0 || done === list.length) {
        opts.onProgress({ done, total: list.length, bytes, phase: 'Baixando o mapa da área' });
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));

  const info: OfflinePack = {
    slug: opts.slug,
    name: opts.name,
    tiles: list.length,
    bytes,
    savedAt: new Date().toISOString(),
  };
  const all = readPacks();
  all[opts.slug] = info;
  writePacks(all);
  return info;
}

/** Remove o pacote de uma base (os tiles compartilhados com outras bases ficam). */
export async function removePack(slug: string, points: PointInfo[], otherPoints: PointInfo[]) {
  const all = readPacks();
  delete all[slug];
  writePacks(all);
  if (!hasCaches()) return;
  const keep = new Set(tilesForPoints(otherPoints).map(([z, x, y]) => `${z}/${x}/${y}`));
  const pack = await caches.open(CACHE_PACK);
  for (const [z, x, y] of tilesForPoints(points)) {
    if (!keep.has(`${z}/${x}/${y}`)) await pack.delete(`https://iem.offline/tiles/${z}/${x}/${y}.pbf`);
  }
}

export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e ? { usage: e.usage ?? 0, quota: e.quota ?? 0 } : null;
  } catch {
    return null;
  }
}

export function fmtBytes(b: number): string {
  if (b < 1e6) return `${Math.max(1, Math.round(b / 1e3))} KB`;
  if (b < 1e9) return `${(b / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: b < 1e7 ? 1 : 0 })} MB`;
  return `${(b / 1e9).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} GB`;
}
