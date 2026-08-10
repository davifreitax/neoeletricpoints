'use client';

import dynamic from "next/dynamic";

const MapApp = dynamic(() => import("@/components/map/MapApp"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-zinc-300">
      Carregando NEP…
    </div>
  ),
});

export function MapAppClient() {
  return <MapApp />;
}
