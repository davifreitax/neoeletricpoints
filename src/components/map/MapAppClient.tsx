'use client';

import dynamic from 'next/dynamic';
import { asset } from '@/lib/base';

function Splash() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-paper">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset('/brand/iem-icon.svg')} alt="" className="h-16 w-16" />
      <div className="text-center">
        <p className="text-base font-semibold text-brand">Indica Electric Map</p>
        <p className="text-xs text-muted">Carregando o mapa…</p>
      </div>
    </div>
  );
}

const MapApp = dynamic(() => import('@/components/map/MapApp'), {
  ssr: false,
  loading: Splash,
});

export function MapAppClient() {
  return <MapApp />;
}
