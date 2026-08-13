'use client';

import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import type { PointInfo } from '@/lib/types';

const EARTH_R = 6371000;
const CONNECT_ZOOM = 12; // a partir da visão de cidade/região, pontos ficam individuais
const MAX_NEIGHBOR_DIST_M = 1200; // liga pontos até ~1,2 km na mesma rota
const MAX_POINTS_IN_VIEW = 5000; // segurança: evita poluição em áreas muito densas
const GRID_STEP = 0.015; // ~1,6 km de latitude (grade para busca localizada)

function distMeters(a: PointInfo, b: PointInfo): number {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.sqrt(h));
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

// Conecta, para cada ponto visível, o seu vizinho mais próximo da MESMA rota
// (alimentador). Linhas finas e translúcidas — só aparecem no zoom detalhado.
export function RouteConnectors({
  points,
  search,
}: {
  points: PointInfo[];
  search: string;
}) {
  const map = useMap();
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!map || points.length === 0) return;

    let raf: number | undefined;
    let cancelled = false;

    const redraw = () => {
      if (raf !== undefined) return;
      raf = requestAnimationFrame(() => {
        raf = undefined;
        if (cancelled) return;

        layerRef.current?.clearLayers();

        const zoom = map.getZoom();
        // Não desenha na visão ampla (clusters) — só no detalhe individual.
        if (zoom < CONNECT_ZOOM) return;

        const b = map.getBounds();
        const q = search.trim().toLowerCase();
        const visible = points.filter((p) => b.contains([p.lat, p.lon]) && matchesSearch(p, q));
        if (visible.length > MAX_POINTS_IN_VIEW) return;

        // Grade espacial para busca de vizinhos localizados (O(n) em vez de O(n²)).
        const grid = new Map<string, PointInfo[]>();
        const bucket = (p: PointInfo) =>
          `${Math.floor(p.lat / GRID_STEP)}:${Math.floor(p.lon / GRID_STEP)}`;
        visible.forEach((p) => {
          const k = bucket(p);
          const cell = grid.get(k);
          if (cell) cell.push(p);
          else grid.set(k, [p]);
        });

        // Agrupa por rota (alimentador), fallback para a base.
        const groups = new Map<string, PointInfo[]>();
        visible.forEach((p) => {
          const key = p.alimentador || p.base;
          const arr = groups.get(key);
          if (arr) arr.push(p);
          else groups.set(key, [p]);
        });

        const group = L.layerGroup();
        const drawn = new Set<string>();
        const color = '#ff2d2d'; // vermelho vivo — máxima visibilidade

        for (const [, arr] of groups) {
          if (arr.length < 2) continue;
          for (const pi of arr) {
            const bx = Math.floor(pi.lon / GRID_STEP);
            const by = Math.floor(pi.lat / GRID_STEP);
            let best: PointInfo | null = null;
            let bestDist = Infinity;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const cell = grid.get(`${by + dy}:${bx + dx}`);
                if (!cell) continue;
                for (const pj of cell) {
                  const key = pj.alimentador || pj.base;
                  if (pj === pi || key !== (pi.alimentador || pi.base)) continue;
                  const d = distMeters(pi, pj);
                  if (d < bestDist) {
                    bestDist = d;
                    best = pj;
                  }
                }
              }
            }
            if (best && bestDist <= MAX_NEIGHBOR_DIST_M) {
              const pairKey =
                pi.id < best.id ? `${pi.id}->${best.id}` : `${best.id}->${pi.id}`;
              if (drawn.has(pairKey)) continue;
              drawn.add(pairKey);
              const latlngs: L.LatLngTuple[] = [
                [pi.lat, pi.lon],
                [best.lat, best.lon],
              ];
              // traço fino e profissional: contorno discreto + linha principal
              L.polyline(latlngs, {
                color: '#111115',
                weight: 3,
                opacity: 0.45,
                smoothFactor: 1.5,
                interactive: false,
                bubblingMouseEvents: false,
              }).addTo(group);
              L.polyline(latlngs, {
                color,
                weight: 1.5,
                opacity: 0.85,
                smoothFactor: 1.5,
                interactive: false,
                bubblingMouseEvents: false,
              }).addTo(group);
            }
          }
        }
        group.addTo(map);
        layerRef.current = group;
      });
    };

    redraw();
    map.on('moveend zoomend', redraw);
    return () => {
      cancelled = true;
      if (raf !== undefined) cancelAnimationFrame(raf);
      map.off('moveend zoomend', redraw);
      layerRef.current?.remove();
    };
  }, [map, points, search]);

  return null;
}
