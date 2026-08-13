'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import Supercluster from 'supercluster';
import { fetchLines, fetchMeta, fetchPoints } from '@/lib/data';
import type { LineInfo, Meta, PointInfo, TypeMeta } from '@/lib/types';
import { PointPopup } from './PointPopup';
import { Sidebar } from './Sidebar';
import { RouteConnectors } from './RouteConnectors';
import { shapeForType } from '@/lib/shapes';

const BRAZIL_CENTER: [number, number] = [-22.2, -41.8];
const DEFAULT_ZOOM = 7;

function shapeDims(shape: string, size: number): { w: number; h: number } {
  if (shape === 'pill') return { w: Math.round(size * 1.7), h: size };
  if (shape === 'tower') return { w: Math.round(size * 0.85), h: Math.round(size * 1.25) };
  return { w: size, h: size };
}

// Ícones acompanham o zoom: quanto maior o zoom aplicado, maior o pino.
function pinSizeForZoom(zoom: number): number {
  return Math.min(64, Math.round(20 + 0.6 * Math.pow(Math.max(zoom - 10, 0), 2)));
}

function makePinIcon(type: TypeMeta, size = 26): L.DivIcon {
  const shape = shapeForType(type.key);
  const dims = shapeDims(shape, size);
  const cls = shape === 'circle' ? 'nep-pin' : `nep-pin nep-shape nep-shape--${shape}`;
  const font = Math.round(Math.min(dims.w, dims.h) * 0.3);
  const ringStyle =
    shape === 'ring' ? `border:3px solid ${type.color};background:transparent;` : '';
  return L.divIcon({
    className: '',
    html: `<div class="${cls}" style="background:${type.color};width:${dims.w}px;height:${dims.h}px;font-size:${font}px;${ringStyle}">${type.short}</div>`,
    iconSize: [dims.w, dims.h],
    iconAnchor: [dims.w / 2, dims.h / 2],
    popupAnchor: [0, -dims.h / 2],
  });
}

function makeClusterIcon(count: number): L.DivIcon {
  const size = Math.min(58, 32 + Math.log10(count) * 14);
  return L.divIcon({
    className: '',
    html: `<div class="nep-cluster" style="width:${size}px;height:${size}px">${count}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function matchesSearch(p: PointInfo, q: string): boolean {
  if (!q) return true;
  return (
    p.id.toLowerCase().includes(q) ||
    p.nome.toLowerCase().includes(q) ||
    p.cidade.toLowerCase().includes(q) ||
    p.base.toLowerCase().includes(q) ||
    p.alimentador.toLowerCase().includes(q)
  );
}

// ---------------------------------------------------------------------------
// Cluster component: renders supercluster output reactively to map bounds/zoom
// ---------------------------------------------------------------------------
function Clusters({
  points,
  types,
  onSelect,
  visibleTypes,
  search,
  highlightedId,
  origin,
}: {
  points: PointInfo[];
  types: Record<string, TypeMeta>;
  onSelect: (p: PointInfo) => void;
  visibleTypes: Set<string>;
  search: string;
  highlightedId: string | null;
  origin?: [number, number] | null;
}) {
  const map = useMap();
  const [view, setView] = useState<{ zoom: number; bounds: L.LatLngBounds } | null>(null);

  const index = useMemo(() => {
    const idx = new Supercluster({
      radius: 45,
      maxZoom: 12, // agrupa só na visão estadual; em cidades/regiões exibe todos os pontos
      minZoom: 1,
      extent: 256,
    });
    idx.load(
      points.map((p, i) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
        properties: { idx: i, tipo: p.tipo },
      }))
    );
    return idx;
  }, [points]);

  useEffect(() => {
    let raf: number | undefined;
    const update = () => {
      if (raf !== undefined) return;
      raf = requestAnimationFrame(() => {
        raf = undefined;
        setView((prev) => {
          const zoom = map.getZoom();
          const b = map.getBounds();
          if (prev && prev.zoom === zoom && prev.bounds.equals(b)) return prev;
          return { zoom, bounds: b };
        });
      });
    };
    update();
    map.on('moveend zoomend', update);
    return () => {
      if (raf !== undefined) cancelAnimationFrame(raf);
      map.off('moveend zoomend', update);
    };
  }, [map, index]);

  const clusters = useMemo(() => {
    if (!view || !index) return [];
    const b = view.bounds;
    return index.getClusters([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], view.zoom);
  }, [index, view]);

  const q = search.trim().toLowerCase();

  if (!view) return null;

  const pinSize = pinSizeForZoom(view.zoom);

  return (
    <>
      {clusters.map((cluster) => {
        const isCluster = cluster.properties.cluster;
        const coords: [number, number] = [
          cluster.geometry.coordinates[1],
          cluster.geometry.coordinates[0],
        ];
        if (isCluster) {
          const count = cluster.properties.point_count as number;
          return (
            <Marker
              key={`c-${cluster.id}`}
              position={coords}
              icon={makeClusterIcon(count)}
              eventHandlers={{
                click: () => {
                  const expansionZoom = index.getClusterExpansionZoom(cluster.id as number);
                  map.flyTo(coords, expansionZoom, { animate: true, duration: 0.5 });
                },
              }}
            >
              <Tooltip>{count.toLocaleString('pt-BR')} ponto(s)</Tooltip>
            </Marker>
          );
        }
        const idx = cluster.properties.idx as number;
        const point = points[idx];
        if (!point) return null;
        if (!visibleTypes.has(point.tipo)) return null;
        if (!matchesSearch(point, q)) return null;
        const type = types[point.tipo] || types.ponto;
        const isHighlighted = highlightedId !== null && point.id === highlightedId;
        return (
          <Marker
            key={`p-${point.id}-${idx}`}
            position={[point.lat, point.lon]}
            icon={makePinIcon(type, isHighlighted ? pinSize + 8 : pinSize)}
            eventHandlers={{ click: () => onSelect(point) }}
          >
            <Popup>
              <PointPopup point={point} types={types} origin={origin} />
            </Popup>
          </Marker>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------
// Dedicated marker for the selected point: always visible even when clustered,
// flies to it and auto-opens the popup.
// ---------------------------------------------------------------------------
function SelectedPointMarker({
  selected,
  types,
  origin,
}: {
  selected: PointInfo | null;
  types: Record<string, TypeMeta>;
  origin?: [number, number] | null;
}) {
  const map = useMap();
  const markerRef = useRef<L.Marker | null>(null);
  const prevId = useRef<string | null>(null);
  const [zoom, setZoom] = useState(map.getZoom());

  useEffect(() => {
    const upd = () => setZoom(map.getZoom());
    map.on('zoomend', upd);
    return () => {
      map.off('zoomend', upd);
    };
  }, [map]);

  useEffect(() => {
    if (!selected) return;
    if (prevId.current === selected.id) return;
    prevId.current = selected.id;
    map.flyTo([selected.lat, selected.lon], Math.max(map.getZoom(), 12), {
      animate: true,
      duration: 1,
    });
    const t = setTimeout(() => {
      markerRef.current?.openPopup();
    }, 1050);
    return () => clearTimeout(t);
  }, [selected, map]);

  if (!selected) return null;
  const type = types[selected.tipo] || types.ponto;
  return (
    <Marker
      ref={markerRef}
      position={[selected.lat, selected.lon]}
      icon={makePinIcon(type, pinSizeForZoom(zoom) + 12)}
      zIndexOffset={1000}
    >
      <Popup>
        <PointPopup point={selected} types={types} origin={origin} />
      </Popup>
    </Marker>
  );
}

// ---------------------------------------------------------------------------
// Lines layer: lazy-loaded per base. Stored coords are [lon,lat]; Leaflet
// polyline expects [lat,lng], so swap them here.
// ---------------------------------------------------------------------------
function Lines({ lines, color }: { lines: LineInfo[]; color: string }) {
  const map = useMap();
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!map || !lines.length) return;
    layer.current?.remove();
    const group = L.layerGroup();
    lines.forEach((ln) => {
      if (ln.coords.length < 2) return;
      const latlngs = ln.coords.map(([lon, lat]): [number, number] => [lat, lon]);
      L.polyline(latlngs, {
        color,
        weight: 1.5,
        opacity: 0.7,
        interactive: false,
      }).addTo(group);
    });
    group.addTo(map);
    layer.current = group;
    return () => {
      layer.current?.remove();
      layer.current = null;
    };
  }, [map, lines, color]);

  return null;
}

// ---------------------------------------------------------------------------
// Main map component
// ---------------------------------------------------------------------------
export function MapApp() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [points, setPoints] = useState<PointInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [visibleTypes, setVisibleTypes] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<PointInfo | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [linesByBase, setLinesByBase] = useState<Record<string, LineInfo[]>>({});
  const [linesLoading, setLinesLoading] = useState<Record<string, boolean>>({});
  const [showAllLines, setShowAllLines] = useState(false);

  const [origin, setOrigin] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [m, p] = await Promise.all([fetchMeta(), fetchPoints()]);
        if (cancelled) return;
        setMeta(m);
        setPoints(p);
        setVisibleTypes(new Set(Object.keys(m.types)));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Erro ao carregar dados');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleLines = useCallback(
    async (slug: string) => {
      if (linesByBase[slug]) {
        setLinesByBase((prev) => {
          const next = { ...prev };
          delete next[slug];
          return next;
        });
        return;
      }
      setLinesLoading((prev) => ({ ...prev, [slug]: true }));
      try {
        const lines = await fetchLines(slug);
        setLinesByBase((prev) => ({ ...prev, [slug]: lines }));
      } catch {
        // ignore
      } finally {
        setLinesLoading((prev) => ({ ...prev, [slug]: false }));
      }
    },
    [linesByBase]
  );

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setOrigin([-22.2, -41.8]);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrigin([pos.coords.latitude, pos.coords.longitude]);
        setLocating(false);
      },
      () => {
        setOrigin([-22.2, -41.8]); // fallback: region center
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  const selectPoint = useCallback((p: PointInfo) => {
    setSelected(p);
    setHighlightedId(p.id);
    // ensure the selected point's type is visible so it stays on the map
    setVisibleTypes((prev) => {
      if (prev.has(p.tipo)) return prev;
      const next = new Set(prev);
      next.add(p.tipo);
      return next;
    });
  }, []);

  const deselect = useCallback(() => {
    setSelected(null);
    setHighlightedId(null);
  }, []);

  // Points matching the current type filter (stable between keystrokes)
  const visiblePoints = useMemo(() => {
    if (visibleTypes.size === 0) return [];
    return points.filter((p) => visibleTypes.has(p.tipo));
  }, [points, visibleTypes]);

  // Global search across ALL points (all types), by código/nome/cidade/base/alimentador
  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const out: PointInfo[] = [];
    for (const p of points) {
      if (
        p.id.toLowerCase().includes(q) ||
        p.nome.toLowerCase().includes(q) ||
        p.cidade.toLowerCase().includes(q) ||
        p.base.toLowerCase().includes(q) ||
        p.alimentador.toLowerCase().includes(q)
      ) {
        out.push(p);
        if (out.length >= 100) break;
      }
    }
    return out;
  }, [points, search]);

  const filteredCount = useMemo(() => {
    if (visibleTypes.size === 0) return 0;
    const q = search.trim().toLowerCase();
    if (!q) return visiblePoints.length;
    return visiblePoints.reduce((n, p) => (matchesSearch(p, q) ? n + 1 : n), 0);
  }, [visiblePoints, search, visibleTypes]);

  const types = meta?.types || {};

  return (
    <div className="flex h-full w-full flex-col overflow-hidden lg:flex-row p-3 gap-3">
      {sidebarOpen && (
        <Sidebar
          meta={meta}
          loading={loading}
          error={error}
          visibleTypes={visibleTypes}
          setVisibleTypes={setVisibleTypes}
          search={search}
          setSearch={setSearch}
          searchResults={searchResults}
          filteredCount={filteredCount}
          totalCount={points.length}
          linesByBase={linesByBase}
          linesLoading={linesLoading}
          toggleLines={toggleLines}
          showAllLines={showAllLines}
          setShowAllLines={setShowAllLines}
          selected={selected}
          onSelect={selectPoint}
          onLocate={locate}
          locating={locating}
          onClose={() => setSidebarOpen(false)}
        />
      )}

      <div className="relative min-h-0 flex-1 rounded-xl border border-border bg-surface-2 shadow-2xl">
        <a
          href="https://neo-eletric-points.vercel.app"
          className="absolute right-2.5 top-2.5 z-[1200] flex items-center gap-1.5 rounded-lg border border-border bg-surface/90 px-2 py-1 shadow-lg backdrop-blur transition-colors hover:border-accent"
          title="NEP — NEO ELETRIC POINTS"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/novo-icone.ico"
            alt=""
            className="h-5 w-5 shrink-0 rounded-md object-contain"
          />
          <span className="text-[11px] font-black uppercase tracking-wide text-foreground">
            NEP
          </span>
        </a>
        {!sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="absolute left-3 top-3 z-[1100] flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-foreground shadow-lg transition-all duration-200 hover:bg-accent hover:text-white focus:outline-none focus:ring-2 focus:ring-accent"
            aria-label="Mostrar barra lateral"
            title="Mostrar barra lateral"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="18" x2="20" y2="18" />
            </svg>
          </button>
        )}
        <MapContainer
          center={BRAZIL_CENTER}
          zoom={DEFAULT_ZOOM}
          minZoom={5}
          maxZoom={19}
          zoomControl={false}
          className="h-full w-full"
          preferCanvas
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {!loading && !error && (
            <Clusters
              points={visiblePoints}
              types={types}
              onSelect={selectPoint}
              visibleTypes={visibleTypes}
              search={search}
              highlightedId={highlightedId}
              origin={origin}
            />
          )}
          {!loading &&
            showAllLines &&
            Object.entries(linesByBase).map(([slug, lines]) => (
              <Lines key={slug} lines={lines} color={slug === 'campos' ? '#2563eb' : '#64748b'} />
            ))}

          {origin && (
            <Marker
              position={origin}
              icon={L.divIcon({
                className: '',
                html: '<div class="nep-pin" style="background:#059669;width:34px;height:34px;font-size:8px">ORIGEM</div>',
                iconSize: [34, 34],
                iconAnchor: [17, 17],
              })}
            >
              <Popup>Origem da rota (sua localização)</Popup>
            </Marker>
          )}

          <SelectedPointMarker selected={selected} types={types} origin={origin} />

          {!loading && !error && (
            <MapDeselectHandler onBackgroundClick={deselect} />
          )}

          {!loading && !error && <RouteConnectors points={visiblePoints} search={search} />}

          {!loading && !error && <ZoomButtons />}

          <MapResize on={sidebarOpen} />
        </MapContainer>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Deselect handler: clicks on empty map (not marker/popup/control) clear the
// selected point so the big pin goes back to normal size.
// ---------------------------------------------------------------------------
function MapDeselectHandler({ onBackgroundClick }: { onBackgroundClick: () => void }) {
  const map = useMap();
  const cb = useRef(onBackgroundClick);
  useEffect(() => {
    cb.current = onBackgroundClick;
  }, [onBackgroundClick]);

  useEffect(() => {
    const handler = (e: L.LeafletMouseEvent) => {
      const target = e.originalEvent.target as HTMLElement | null;
      if (!target?.closest) return;
      const isMarker = target.closest('.leaflet-marker-icon');
      const isCtrl = target.closest('.leaflet-control');
      const isPopup = target.closest('.leaflet-popup');
      if (isMarker || isCtrl || isPopup) return;
      cb.current();
    };
    map.on('click', handler);
    return () => {
      map.off('click', handler);
    };
  }, [map]);

  return null;
}

// ---------------------------------------------------------------------------
// Recalcula o tamanho do mapa quando a barra lateral é ocultada/mostrada.
// ---------------------------------------------------------------------------
function MapResize({ on }: { on: boolean }) {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 60);
    return () => clearTimeout(t);
  }, [map, on]);
  return null;
}

function ZoomButtons() {
  const map = useMap();
  return (
    <div className="absolute bottom-4 right-4 z-[1000] flex flex-col overflow-hidden rounded-lg border border-border shadow-lg glass">
      <button
        onClick={() => map.zoomIn()}
        className="flex h-9 w-9 items-center justify-center rounded text-lg text-foreground transition-all duration-200 hover:bg-accent hover:text-white focus:outline-none focus:ring-2 focus:ring-accent"
        aria-label="Aproximar"
        title="Aproximar"
      >
        +
      </button>
      <button
        onClick={() => map.zoomOut()}
        className="flex h-9 w-9 items-center justify-center rounded text-lg text-foreground transition-all duration-200 hover:bg-accent hover:text-white focus:outline-none focus:ring-2 focus:ring-accent"
        aria-label="Afastar"
        title="Afastar"
      >
        −
      </button>
    </div>
  );
}

export default MapApp;
