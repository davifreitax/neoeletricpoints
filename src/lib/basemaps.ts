// Mapas de fundo do IEM.
// Os mapas vetoriais vêm do OpenFreeMap (gratuito, sem chave e sem limite de
// uso, inclusive comercial), com nomes de ruas, bairros, comércios e
// edificações. São desenhados com MapLibre dentro do Leaflet.

import type { StyleSpecification, LayerSpecification, SourceSpecification } from 'maplibre-gl';
import { CACHE_META, cachedFetch, toProtocol } from './offline';

export type BasemapKind = 'vector' | 'raster';

export interface Basemap {
  key: string;
  label: string;
  hint: string;
  kind: BasemapKind;
  /** raster: URL de tiles · vector: URL do estilo base */
  url: string;
  attribution: string;
  /** vetorial: transforma o estilo base (ex.: satélite com ruas) */
  variant?: 'hybrid';
  maxNativeZoom?: number;
  subdomains?: string;
  /** só aparece como reserva automática, não no menu */
  hidden?: boolean;
}

const OFM = 'https://tiles.openfreemap.org/styles';
const ESRI_IMAGERY =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const OFM_ATTR =
  '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';
const ESRI_ATTR = 'Imagens &copy; Esri, Maxar, Earthstar Geographics';

export const BASEMAPS: Basemap[] = [
  {
    key: 'detalhado',
    label: 'Detalhado',
    hint: 'Ruas, bairros, comércios e edificações',
    kind: 'vector',
    url: `${OFM}/liberty`,
    attribution: OFM_ATTR,
  },
  {
    key: 'hibrido',
    label: 'Satélite com ruas',
    hint: 'Imagem de satélite com nomes de ruas e bairros',
    kind: 'vector',
    url: `${OFM}/liberty`,
    variant: 'hybrid',
    attribution: `${ESRI_ATTR} | ${OFM_ATTR}`,
  },
  {
    key: 'claro',
    label: 'Claro',
    hint: 'Fundo neutro que destaca os ativos',
    kind: 'vector',
    url: `${OFM}/positron`,
    attribution: OFM_ATTR,
  },
  {
    key: 'satelite',
    label: 'Satélite',
    hint: 'Só a imagem, sem rótulos',
    kind: 'raster',
    url: ESRI_IMAGERY,
    attribution: ESRI_ATTR,
    maxNativeZoom: 18,
  },
  {
    key: 'osm',
    label: 'OpenStreetMap',
    hint: 'Mapa simples (reserva)',
    kind: 'raster',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    subdomains: 'abc',
    hidden: true,
  },
];

export const DEFAULT_BASEMAP = 'detalhado';
export const FALLBACK_BASEMAP = 'osm';

// ---------------------------------------------------------------------------
// Ajustes no estilo
// ---------------------------------------------------------------------------
type Json = unknown;

/** Troca nomes em inglês por português (name:pt), caindo para o nome local. */
function localize(expr: Json): Json {
  if (Array.isArray(expr)) {
    if (expr.length === 2 && expr[0] === 'get' && (expr[1] === 'name_en' || expr[1] === 'name:en')) {
      return ['coalesce', ['get', 'name:pt'], ['get', 'name']];
    }
    return expr.map(localize);
  }
  if (expr && typeof expr === 'object') {
    return Object.fromEntries(Object.entries(expr).map(([k, v]) => [k, localize(v)]));
  }
  if (typeof expr === 'string' && /\{name(_en|:en)\}/.test(expr)) return '{name}';
  return expr;
}

const HYBRID_KEEP = new Set([
  'transportation',
  'transportation_name',
  'place',
  'boundary',
  'water_name',
  'poi',
  'aerodrome_label',
]);

function toHybrid(style: StyleSpecification): StyleSpecification {
  const layers: LayerSpecification[] = [];
  for (const l of style.layers) {
    if (l.type !== 'line' && l.type !== 'symbol') continue;
    const sl = (l as { 'source-layer'?: string })['source-layer'];
    if (!sl || !HYBRID_KEEP.has(sl)) continue;
    const copy = JSON.parse(JSON.stringify(l)) as LayerSpecification & {
      paint?: Record<string, unknown>;
      layout?: Record<string, unknown>;
    };
    copy.paint = copy.paint ?? {};
    if (copy.type === 'line') {
      // ruas translúcidas para não esconder a imagem
      copy.paint['line-opacity'] = sl === 'boundary' ? 0.8 : 0.55;
    } else if (copy.layout?.['text-field']) {
      copy.paint['text-color'] = '#ffffff';
      copy.paint['text-halo-color'] = 'rgba(15,30,54,0.92)';
      copy.paint['text-halo-width'] = 1.6;
    }
    layers.push(copy);
  }
  return {
    ...style,
    sources: {
      ...style.sources,
      esri: { type: 'raster', tiles: [ESRI_IMAGERY], tileSize: 256, maxzoom: 18 },
    },
    layers: [{ id: 'esri-imagery', type: 'raster', source: 'esri' }, ...layers],
  };
}

/**
 * Troca os endereços do estilo pelo protocolo offline do IEM: o TileJSON é
 * resolvido aqui (e guardado), e tiles, fontes e sprites passam a ser lidos do
 * aparelho quando já foram salvos.
 */
async function offlineReady(style: StyleSpecification): Promise<StyleSpecification> {
  const sources: Record<string, SourceSpecification> = {};
  for (const [id, src] of Object.entries(style.sources)) {
    const s = src as SourceSpecification & { url?: string; tiles?: string[] };
    if (s.url && /openfreemap\.org/.test(s.url) && (s.type === 'vector' || s.type === 'raster')) {
      try {
        const tj = (await (
          await cachedFetch(s.url, { strategy: 'network-first', cache: CACHE_META })
        ).json()) as { tiles: string[]; minzoom?: number; maxzoom?: number; bounds?: number[] };
        const { url: _omit, ...rest } = s;
        void _omit;
        sources[id] = {
          ...rest,
          tiles: tj.tiles.map(toProtocol),
          minzoom: tj.minzoom ?? 0,
          maxzoom: tj.maxzoom ?? 14,
        } as SourceSpecification;
        continue;
      } catch {
        // sem TileJSON salvo: mantém a fonte original (só funciona online)
      }
    }
    if (s.tiles && s.tiles.some((t) => /openfreemap\.org/.test(t))) {
      sources[id] = { ...s, tiles: s.tiles.map(toProtocol) } as SourceSpecification;
      continue;
    }
    sources[id] = s;
  }
  const sprite =
    typeof style.sprite === 'string'
      ? toProtocol(style.sprite)
      : style.sprite?.map((sp) => ({ ...sp, url: toProtocol(sp.url) }));
  return { ...style, sources, glyphs: style.glyphs ? toProtocol(style.glyphs) : style.glyphs, sprite };
}

const styleCache = new Map<string, Promise<StyleSpecification>>();

export function loadVectorStyle(b: Basemap): Promise<StyleSpecification> {
  const key = `${b.url}|${b.variant ?? ''}`;
  let p = styleCache.get(key);
  if (!p) {
    p = cachedFetch(b.url, { strategy: 'network-first', cache: CACHE_META })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<StyleSpecification>;
      })
      .then(async (style) => {
        const localized = {
          ...style,
          layers: style.layers.map((l) => localize(l) as LayerSpecification),
        };
        const ready = await offlineReady(localized);
        return b.variant === 'hybrid' ? toHybrid(ready) : ready;
      });
    p.catch(() => styleCache.delete(key));
    styleCache.set(key, p);
  }
  return p;
}

/** Estilos que o pacote offline precisa guardar. */
export const OFFLINE_STYLE_URLS = [...new Set(BASEMAPS.filter((b) => b.kind === 'vector').map((b) => b.url))];
