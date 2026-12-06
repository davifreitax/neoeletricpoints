'use client';

import { useEffect, useRef } from 'react';
import { TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { loadVectorStyle, type Basemap } from '@/lib/basemaps';
import { registerMapProtocol } from '@/lib/offline';

/** Mapa vetorial (MapLibre) dentro do Leaflet, carregado sob demanda. */
function VectorBasemap({ basemap, onFail }: { basemap: Basemap; onFail: () => void }) {
  const map = useMap();
  const failRef = useRef(onFail);
  useEffect(() => {
    failRef.current = onFail;
  }, [onFail]);

  useEffect(() => {
    let layer: L.Layer | null = null;
    let cancelled = false;
    let loaded = false;

    const fail = () => {
      if (cancelled || loaded) return;
      cancelled = true;
      failRef.current();
    };

    // só o carregamento do estilo tem prazo; os tiles podem demorar em rede lenta
    const timer = setTimeout(fail, 20000);
    (async () => {
      try {
        const [{ maplibreGL }, style] = await Promise.all([
          import('@maplibre/maplibre-gl-leaflet'),
          loadVectorStyle(basemap),
          registerMapProtocol(),
        ]);
        clearTimeout(timer);
        if (cancelled) return;
        const gl = maplibreGL({ style, attribution: basemap.attribution } as L.LeafletMaplibreGLOptions);
        gl.addTo(map);
        layer = gl;
        map.attributionControl?.addAttribution(basemap.attribution);
        const glMap = gl.getMaplibreMap();
        glMap.once('load', () => {
          loaded = true;
        });
      } catch {
        fail();
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (layer) {
        layer.remove();
        map.attributionControl?.removeAttribution(basemap.attribution);
      }
    };
  }, [map, basemap]);

  return null;
}

export function BasemapLayer({ basemap, onFail }: { basemap: Basemap; onFail: () => void }) {
  if (basemap.kind === 'vector') return <VectorBasemap key={basemap.key} basemap={basemap} onFail={onFail} />;
  return (
    <TileLayer
      key={basemap.key}
      url={basemap.url}
      attribution={basemap.attribution}
      subdomains={basemap.subdomains ?? 'abc'}
      maxNativeZoom={basemap.maxNativeZoom ?? 19}
      maxZoom={20}
    />
  );
}
