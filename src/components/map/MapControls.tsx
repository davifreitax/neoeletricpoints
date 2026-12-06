'use client';

import { useEffect, useState } from 'react';
import type L from 'leaflet';
import { BASEMAPS } from '@/lib/basemaps';
import {
  IconExpand,
  IconHome,
  IconLayers,
  IconLocate,
  IconMinus,
  IconPlus,
  IconShrink,
} from '@/components/ui/Icons';

const PREVIEW: Record<string, string> = {
  detalhado:
    'linear-gradient(160deg,#f8f4f0 0 30%,#ffffff 30% 34%,#f8f4f0 34% 52%,#fcd68a 52% 56%,#e2efd9 56% 74%,#a9d3f0 74%)',
  hibrido: 'linear-gradient(160deg,#3b5323 0 42%,#f5f5f5 42% 45%,#55683a 45% 66%,#f5f5f5 66% 69%,#2f4a5e 69%)',
  claro: 'linear-gradient(160deg,#fafafa 0 45%,#e3e3e3 45% 49%,#fafafa 49% 72%,#d4dadc 72%)',
  satelite: 'linear-gradient(160deg,#3b5323 0 40%,#6b7f4a 40% 60%,#2f4a5e 60%)',
};

export function MapControls({
  map,
  basemap,
  setBasemap,
  onLocate,
  locating,
  following,
  onHome,
  fullscreenTarget,
}: {
  map: L.Map | null;
  basemap: string;
  setBasemap: (k: string) => void;
  onLocate: () => void;
  locating: boolean;
  following: boolean;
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
          <div className="iem-float iem-rise absolute right-12 top-0 w-64 p-2">
            <p className="px-1.5 pb-1.5 text-xs font-medium text-muted">Tipo de mapa</p>
            <div className="grid grid-cols-2 gap-1.5">
              {BASEMAPS.filter((b) => !b.hidden).map((b) => (
                <button
                  key={b.key}
                  onClick={() => {
                    setBasemap(b.key);
                    setLayersOpen(false);
                  }}
                  title={b.hint}
                  className={`rounded-lg border p-1 text-left text-xs ${
                    basemap === b.key ? 'border-signal ring-2 ring-signal/20' : 'border-line hover:border-signal'
                  }`}
                >
                  <span className="mb-1 block h-10 rounded-md" style={{ background: PREVIEW[b.key] }} />
                  <span className={`block px-0.5 font-medium leading-tight ${basemap === b.key ? 'text-brand' : 'text-ink'}`}>
                    {b.label}
                  </span>
                </button>
              ))}
            </div>
            <p className="px-1.5 pt-2 text-[11.5px] leading-snug text-muted">
              {BASEMAPS.find((b) => b.key === basemap)?.hint}
            </p>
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
          className={`iem-ctrl ${following ? '!bg-signal !text-white' : ''}`}
          onClick={onLocate}
          aria-pressed={following}
          aria-label={following ? 'Parar de seguir minha posição' : 'Seguir minha posição pelo GPS'}
          title={following ? 'Parar de seguir minha posição' : 'Seguir minha posição pelo GPS'}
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
