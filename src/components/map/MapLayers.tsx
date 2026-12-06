'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Circle, Marker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import Supercluster from 'supercluster';
import type { LineInfo, PointInfo } from '@/lib/types';
import type { LatLon } from '@/lib/geo';
import { fmtInt } from '@/lib/text';
import { DETAIL_ZOOM } from './PointsCanvas';

// ---------------------------------------------------------------------------
// Agrupamentos na visão estadual (zoom < 12)
// ---------------------------------------------------------------------------
function clusterIcon(count: number): L.DivIcon {
  const size = Math.round(Math.min(58, 28 + Math.log10(count) * 8));
  const tier = count >= 1000 ? ' iem-cluster--lg' : count >= 100 ? ' iem-cluster--md' : '';
  const label = count >= 10000 ? `${Math.round(count / 1000)} mil` : fmtInt(count);
  return L.divIcon({
    className: '',
    html: `<div class="iem-cluster${tier}" style="width:${size}px;height:${size}px">${label}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function Clusters({ points }: { points: PointInfo[] }) {
  const map = useMap();
  const [view, setView] = useState<{ zoom: number; bbox: [number, number, number, number] } | null>(
    null
  );

  const index = useMemo(() => {
    const idx = new Supercluster({ radius: 85, maxZoom: DETAIL_ZOOM - 1, minZoom: 1, extent: 256 });
    idx.load(
      points.map((p) => ({
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] },
        properties: {},
      }))
    );
    return idx;
  }, [points]);

  useEffect(() => {
    const update = () => {
      const b = map.getBounds();
      setView({ zoom: map.getZoom(), bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()] });
    };
    update();
    map.on('moveend', update);
    return () => {
      map.off('moveend', update);
    };
  }, [map]);

  const items = useMemo(() => {
    if (!view || view.zoom >= DETAIL_ZOOM) return [];
    return index.getClusters(view.bbox, Math.floor(view.zoom));
  }, [index, view]);

  return (
    <>
      {items.map((c, i) => {
        const pos: [number, number] = [c.geometry.coordinates[1], c.geometry.coordinates[0]];
        const isCluster = Boolean(c.properties && (c.properties as { cluster?: boolean }).cluster);
        const count = isCluster ? (c.properties as { point_count: number }).point_count : 1;
        return (
          <Marker
            key={isCluster ? `c${c.id}` : `s${i}-${pos[0]}`}
            position={pos}
            icon={clusterIcon(count)}
            eventHandlers={{
              click: () => {
                const z = isCluster
                  ? Math.max(index.getClusterExpansionZoom(c.id as number), map.getZoom() + 1)
                  : DETAIL_ZOOM + 2;
                map.flyTo(pos, Math.min(z, 18), { duration: 0.6 });
              },
            }}
          >
            <Tooltip direction="top" offset={[0, -10]}>
              {fmtInt(count)} {count === 1 ? 'ativo' : 'ativos'} — clique para aproximar
            </Tooltip>
          </Marker>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------
// Rede de média tensão (carregada sob demanda por base)
// ---------------------------------------------------------------------------
export function NetworkLines({ lines, color }: { lines: LineInfo[]; color: string }) {
  const map = useMap();
  useEffect(() => {
    if (!lines.length) return;
    const renderer = L.canvas({ padding: 0.3 });
    const group = L.layerGroup();
    for (const ln of lines) {
      if (ln.coords.length < 2) continue;
      L.polyline(
        ln.coords.map(([lon, lat]) => [lat, lon] as [number, number]),
        { color, weight: 1.6, opacity: 0.75, interactive: false, renderer }
      ).addTo(group);
    }
    group.addTo(map);
    return () => {
      group.remove();
    };
  }, [map, lines, color]);
  return null;
}

// ---------------------------------------------------------------------------
// Minha localização e pino de coordenada pesquisada
// ---------------------------------------------------------------------------
const meIcon = L.divIcon({
  className: '',
  html: '<div class="iem-me"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});
const coordIcon = L.divIcon({
  className: '',
  html: '<div class="iem-coord-pin"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 26],
});

function meIconFor(heading: number | null) {
  if (heading === null) return meIcon;
  return L.divIcon({
    className: '',
    html: `<div class="iem-me-dir" style="transform:rotate(${Math.round(heading)}deg)"></div><div class="iem-me"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

export function MyLocation({
  pos,
  accuracy,
  heading = null,
}: {
  pos: LatLon;
  accuracy: number | null;
  heading?: number | null;
}) {
  return (
    <>
      {accuracy !== null && accuracy < 3000 && (
        <Circle
          center={pos}
          radius={accuracy}
          pathOptions={{ color: '#1f6feb', weight: 1, fillColor: '#1f6feb', fillOpacity: 0.08 }}
          interactive={false}
        />
      )}
      <Marker position={pos} icon={meIconFor(heading)} zIndexOffset={900}>
        <Tooltip direction="top" offset={[0, -10]}>
          Você está aqui
        </Tooltip>
      </Marker>
    </>
  );
}

export function CoordinatePin({ pos }: { pos: LatLon }) {
  return (
    <Marker position={pos} icon={coordIcon} zIndexOffset={800}>
      <Tooltip direction="top" offset={[0, -24]} permanent>
        {pos[0].toFixed(5)}, {pos[1].toFixed(5)}
      </Tooltip>
    </Marker>
  );
}

// ---------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------
export interface FlyRequest {
  to: LatLon;
  zoom?: number;
  /** desloca o alvo para baixo (px) para que o ponto fique acima de um painel */
  offsetY?: number;
  /** muda a cada pedido para permitir voar duas vezes ao mesmo lugar */
  seq: number;
}

export function FlyController({
  request,
  bounds,
}: {
  request: FlyRequest | null;
  bounds?: { box: [LatLon, LatLon]; seq: number } | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (!request) return;
    const z = request.zoom ?? Math.max(map.getZoom(), 16);
    let target = L.latLng(request.to);
    if (request.offsetY) target = map.unproject(map.project(target, z).add([0, request.offsetY]), z);
    map.flyTo(target, z, { duration: 0.9 });
  }, [map, request]);
  useEffect(() => {
    if (!bounds) return;
    map.flyToBounds(bounds.box, { padding: [60, 60], duration: 0.9, maxZoom: 16 });
  }, [map, bounds]);
  return null;
}

export function MapResize({ deps }: { deps: unknown[] }) {
  const map = useMap();
  const key = JSON.stringify(deps);
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 220);
    return () => clearTimeout(t);
  }, [map, key]);
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

export function ZoomWatcher({ onZoom }: { onZoom: (z: number) => void }) {
  const map = useMap();
  const cb = useRef(onZoom);
  useEffect(() => {
    cb.current = onZoom;
  }, [onZoom]);
  useEffect(() => {
    const h = () => cb.current(map.getZoom());
    h();
    map.on('zoomend', h);
    return () => {
      map.off('zoomend', h);
    };
  }, [map]);
  return null;
}
