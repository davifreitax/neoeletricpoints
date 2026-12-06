'use client';

import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import type { PointInfo } from '@/lib/types';
import { ASSET_STYLES, assetMarkerSvg, assetStyle, svgDataUrl } from '@/lib/assets';

/** Zoom a partir do qual cada ativo é desenhado individualmente. */
export const DETAIL_ZOOM = 12;

export function pinSizeForZoom(zoom: number): number {
  const table: Record<number, number> = { 12: 15, 13: 18, 14: 22, 15: 26, 16: 30, 17: 34, 18: 38 };
  if (zoom >= 18) return 40;
  return table[Math.floor(zoom)] ?? 15;
}

// Imagens pré-renderizadas de cada marcador (uma vez por sessão).
const sprites = new Map<string, HTMLImageElement>();
let spritesReady: Promise<void> | null = null;
function loadSprites(): Promise<void> {
  if (spritesReady) return spritesReady;
  const jobs: Promise<void>[] = [];
  for (const key of Object.keys(ASSET_STYLES)) {
    for (const sel of [false, true]) {
      const img = new Image();
      img.decoding = 'async';
      // 48 unidades de viewBox → desenhado em alta resolução para telas retina
      const svg = assetMarkerSvg(key, { selected: sel }).replace(
        'width="48" height="48"',
        'width="144" height="144"'
      );
      img.src = svgDataUrl(svg);
      sprites.set(`${key}${sel ? ':sel' : ''}`, img);
      jobs.push(
        img.decode().catch(
          () =>
            new Promise<void>((res) => {
              img.onload = () => res();
              img.onerror = () => res();
            })
        )
      );
    }
  }
  spritesReady = Promise.all(jobs).then(() => undefined);
  return spritesReady;
}

// Ordem de desenho: equipamentos de proteção e manobra ficam por cima dos
// transformadores e postes, que são muito mais numerosos.
const LAYER_ORDER: Record<string, number> = {
  ponto: 0,
  cd: 1,
  torre_at: 2,
  chave_fusivel: 3,
  chave_fusivel_lamina: 4,
  chave_fusivel_religadora: 4,
  chave_faca: 4,
  chave_na: 5,
  chave_op_carga: 5,
  seccionalizador: 6,
  fusesaver: 6,
  tripsaver: 6,
  regulador: 7,
  ctl: 7,
  religador: 8,
  saida_alimentador: 9,
};

interface Drawn {
  x: number;
  y: number;
  r: number;
  p: PointInfo;
}

class PointsLayer extends L.Layer {
  private canvas!: HTMLCanvasElement;
  private label!: HTMLDivElement;
  private points: PointInfo[] = [];
  private selectedIdx: number | null = null;
  private drawn: Drawn[] = [];
  private grid = new Map<string, Drawn[]>();
  private frame = 0;
  private hovered: PointInfo | null = null;
  onPick: (p: PointInfo) => void = () => {};
  onEmpty: () => void = () => {};

  setPoints(points: PointInfo[]) {
    this.points = points;
    this.schedule();
  }

  setSelected(idx: number | null) {
    this.selectedIdx = idx;
    this.schedule();
  }

  onAdd(map: L.Map): this {
    this.canvas = L.DomUtil.create('canvas', 'iem-points-canvas leaflet-zoom-hide');
    // painel próprio, acima das linhas da rede e abaixo dos marcadores
    let pane = map.getPane('iemPoints');
    if (!pane) {
      pane = map.createPane('iemPoints');
      pane.style.zIndex = '450';
      pane.style.pointerEvents = 'none';
    }
    pane.appendChild(this.canvas);
    this.label = L.DomUtil.create('div', 'iem-hover-label');
    this.label.style.display = 'none';
    map.getContainer().appendChild(this.label);
    map.on('moveend zoomend resize viewreset', this.schedule, this);
    map.on('zoomstart', this.hideWhileZooming, this);
    map.on('click', this.handleClick, this);
    map.on('mousemove', this.handleMove, this);
    map.on('mouseout', this.clearHover, this);
    loadSprites().then(() => this.schedule());
    this.schedule();
    return this;
  }

  onRemove(map: L.Map): this {
    map.off('moveend zoomend resize viewreset', this.schedule, this);
    map.off('zoomstart', this.hideWhileZooming, this);
    map.off('click', this.handleClick, this);
    map.off('mousemove', this.handleMove, this);
    map.off('mouseout', this.clearHover, this);
    cancelAnimationFrame(this.frame);
    this.canvas.remove();
    this.label.remove();
    return this;
  }

  private hideWhileZooming() {
    this.canvas.classList.add('is-zooming');
    this.clearHover();
  }

  private schedule = () => {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.draw());
  };

  private draw() {
    const map = this._map;
    if (!map) return;
    const size = map.getSize();
    const dpr = window.devicePixelRatio || 1;
    const c = this.canvas;
    c.width = Math.round(size.x * dpr);
    c.height = Math.round(size.y * dpr);
    c.style.width = `${size.x}px`;
    c.style.height = `${size.y}px`;
    L.DomUtil.setPosition(c, map.containerPointToLayerPoint([0, 0]));
    c.classList.remove('is-zooming');

    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.x, size.y);
    this.drawn = [];
    this.grid.clear();

    const zoom = map.getZoom();
    if (zoom < DETAIL_ZOOM) return;

    const pin = pinSizeForZoom(zoom);
    const pad = pin;
    const b = map.getBounds().pad(0.05);
    const s = b.getSouth();
    const n = b.getNorth();
    const w = b.getWest();
    const e = b.getEast();

    let selected: Drawn | null = null;
    const visible: Drawn[] = [];
    for (const p of this.points) {
      if (p.lat < s || p.lat > n || p.lon < w || p.lon > e) continue;
      const pt = map.latLngToContainerPoint([p.lat, p.lon]);
      if (pt.x < -pad || pt.y < -pad || pt.x > size.x + pad || pt.y > size.y + pad) continue;
      const d: Drawn = { x: pt.x, y: pt.y, r: pin / 2, p };
      if (p.idx === this.selectedIdx) {
        selected = d;
        continue;
      }
      visible.push(d);
    }
    visible.sort((a, b) => (LAYER_ORDER[a.p.tipo] ?? 0) - (LAYER_ORDER[b.p.tipo] ?? 0));
    // o sprite tem margem (viewBox -4..44): desenha 1,2× o tamanho do pino
    const full = pin * 1.2;
    for (const d of visible) {
      const img = sprites.get(d.p.tipo) ?? sprites.get('ponto');
      if (img?.complete) ctx.drawImage(img, d.x - full / 2, d.y - full / 2, full, full);
      this.drawn.push(d);
    }
    if (selected) {
      const big = pin + 14;
      const img = sprites.get(`${selected.p.tipo}:sel`) ?? sprites.get('ponto:sel');
      const fullSel = big * 1.2;
      if (img?.complete)
        ctx.drawImage(img, selected.x - fullSel / 2, selected.y - fullSel / 2, fullSel, fullSel);
      selected.r = big / 2;
      this.drawn.push(selected);
    }

    for (const d of this.drawn) {
      const k = `${Math.floor(d.x / 40)}:${Math.floor(d.y / 40)}`;
      const cell = this.grid.get(k);
      if (cell) cell.push(d);
      else this.grid.set(k, [d]);
    }
  }

  private hit(x: number, y: number): PointInfo | null {
    const cx = Math.floor(x / 40);
    const cy = Math.floor(y / 40);
    let best: Drawn | null = null;
    let bestD = Infinity;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cell = this.grid.get(`${cx + dx}:${cy + dy}`);
        if (!cell) continue;
        for (const d of cell) {
          const dist = Math.hypot(d.x - x, d.y - y);
          const reach = Math.max(d.r, 9) + 2;
          // o ativo selecionado e os desenhados por último ficam por cima
          if (dist <= reach && dist <= bestD) {
            best = d;
            bestD = dist;
          }
        }
      }
    }
    return best?.p ?? null;
  }

  private handleClick(e: L.LeafletMouseEvent) {
    const target = e.originalEvent.target as HTMLElement | null;
    if (target?.closest?.('.leaflet-marker-icon, .leaflet-control')) return;
    const p = this.hit(e.containerPoint.x, e.containerPoint.y);
    if (p) {
      L.DomEvent.stop(e.originalEvent);
      this.onPick(p);
    } else {
      this.onEmpty();
    }
  }

  private handleMove(e: L.LeafletMouseEvent) {
    const p = this.hit(e.containerPoint.x, e.containerPoint.y);
    const container = this._map?.getContainer();
    if (!container) return;
    if (p === this.hovered) {
      if (p) this.placeLabel(e.containerPoint.x, e.containerPoint.y);
      return;
    }
    this.hovered = p;
    if (!p) {
      this.clearHover();
      return;
    }
    container.style.cursor = 'pointer';
    const st = assetStyle(p.tipo);
    this.label.textContent = p.id || p.nome || st.label;
    const sub = document.createElement('small');
    sub.textContent = st.label;
    this.label.appendChild(sub);
    this.label.style.display = 'block';
    this.placeLabel(e.containerPoint.x, e.containerPoint.y);
  }

  private placeLabel(x: number, y: number) {
    this.label.style.left = `${x}px`;
    this.label.style.top = `${y - 8}px`;
  }

  private clearHover = () => {
    this.hovered = null;
    if (this.label) this.label.style.display = 'none';
    const container = this._map?.getContainer();
    if (container) container.style.cursor = '';
  };
}

export function PointsCanvas({
  points,
  selectedIdx,
  onPick,
  onEmpty,
}: {
  points: PointInfo[];
  selectedIdx: number | null;
  onPick: (p: PointInfo) => void;
  onEmpty: () => void;
}) {
  const map = useMap();
  const layerRef = useRef<PointsLayer | null>(null);

  useEffect(() => {
    const layer = new PointsLayer();
    layer.addTo(map);
    layerRef.current = layer;
    return () => {
      layer.remove();
      layerRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    layerRef.current?.setPoints(points);
  }, [points]);

  useEffect(() => {
    layerRef.current?.setSelected(selectedIdx);
  }, [selectedIdx]);

  useEffect(() => {
    if (!layerRef.current) return;
    layerRef.current.onPick = onPick;
    layerRef.current.onEmpty = onEmpty;
  }, [onPick, onEmpty]);

  return null;
}
