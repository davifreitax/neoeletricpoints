'use client';

import { useEffect, useState } from 'react';
import type L from 'leaflet';
import {
  IconExpand,
  IconHome,
  IconLayers,
  IconLocate,
  IconMinus,
  IconPlus,
  IconShrink,
} from '@/components/ui/Icons';

export interface Basemap {
  key: string;
  label: string;
  url: string;
  attribution: string;
  maxNativeZoom?: number;
  subdomains?: string;
}

export const BASEMAPS: Basemap[] = [
  {
    key: 'ruas',
    label: 'Ruas',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
  },
  {
    key: 'claro',
    label: 'Claro',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
  },
  {
    key: 'satelite',
    label: 'Satélite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Imagens &copy; Esri, Maxar, Earthstar Geographics',
    maxNativeZoom: 18,
  },
  {
    key: 'osm',
    label: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    subdomains: 'abc',
  },
];

const PREVIEW: Record<string, string> = {
  ruas: 'linear-gradient(135deg,#f2efe9 0 45%,#fbd58a 45% 50%,#f2efe9 50% 70%,#aad3df 70%)',
  claro: 'linear-gradient(135deg,#fafafa 0 45%,#e3e3e3 45% 50%,#fafafa 50% 70%,#d4dadc 70%)',
  satelite: 'linear-gradient(135deg,#3b5323 0 40%,#6b7f4a 40% 60%,#2f4a5e 60%)',
  osm: 'linear-gradient(135deg,#f2efe9 0 45%,#e892a2 45% 50%,#f2efe9 50% 70%,#aad3df 70%)',
};

export function MapControls({
  map,
  basemap,
  setBasemap,
  onLocate,
  locating,
  hasLocation,
  onHome,
  fullscreenTarget,
}: {
  map: L.Map | null;
  basemap: string;
  setBasemap: (k: string) => void;
  onLocate: () => void;
  locating: boolean;
  hasLocation: boolean;
  onHome: () => void;
  fullscreenTarget: () => HTMLElement | null;
}) {
  const [layersOpen, setLayersOpen] = useState(false);
  const [fs, setFs] = useState(false);

  useEffect(() => {
    const h = () => setFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);

  const toggleFs = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await fullscreenTarget()?.requestFullscreen();
    } catch {
      // navegador sem suporte (ex.: iPhone): ignora
    }
  };

  return (
    <div
      className="pointer-events-auto absolute right-3 top-3 z-[1000] flex flex-col items-end gap-2"
    >
      <div className="iem-float relative">
        <button
          className="iem-ctrl rounded-[13px]"
          onClick={() => setLayersOpen(!layersOpen)}
          aria-expanded={layersOpen}
          aria-label="Tipo de mapa"
          title="Tipo de mapa"
        >
          <IconLayers />
        </button>
        {layersOpen && (
          <div className="iem-float iem-rise absolute right-12 top-0 w-56 p-2">
            <p className="px-1.5 pb-1.5 text-xs font-medium text-muted">Tipo de mapa</p>
            <div className="grid grid-cols-2 gap-1.5">
              {BASEMAPS.map((b) => (
                <button
                  key={b.key}
                  onClick={() => {
                    setBasemap(b.key);
                    setLayersOpen(false);
                  }}
                  className={`rounded-lg border p-1 text-left text-xs ${
                    basemap === b.key ? 'border-signal ring-2 ring-signal/20' : 'border-line hover:border-signal'
                  }`}
                >
                  <span className="mb-1 block h-10 rounded-md" style={{ background: PREVIEW[b.key] }} />
                  <span className={`px-0.5 font-medium ${basemap === b.key ? 'text-brand' : 'text-ink'}`}>{b.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="iem-float flex flex-col divide-y divide-line-soft overflow-hidden">
        <button className="iem-ctrl" onClick={() => map?.zoomIn()} aria-label="Aproximar" title="Aproximar">
          <IconPlus />
        </button>
        <button className="iem-ctrl" onClick={() => map?.zoomOut()} aria-label="Afastar" title="Afastar">
          <IconMinus />
        </button>
      </div>

      <div className="iem-float flex flex-col divide-y divide-line-soft overflow-hidden">
        <button
          className="iem-ctrl"
          onClick={onLocate}
          aria-pressed={hasLocation}
          aria-label="Minha localização"
          title="Minha localização"
        >
          <IconLocate className={locating ? 'animate-spin' : ''} />
        </button>
        <button className="iem-ctrl" onClick={onHome} aria-label="Ver todas as bases" title="Ver todas as bases">
          <IconHome />
        </button>
        <button
          className="iem-ctrl"
          onClick={toggleFs}
          aria-pressed={fs}
          aria-label={fs ? 'Sair da tela cheia' : 'Tela cheia'}
          title={fs ? 'Sair da tela cheia' : 'Tela cheia'}
        >
          {fs ? <IconShrink /> : <IconExpand />}
        </button>
      </div>
    </div>
  );
}
