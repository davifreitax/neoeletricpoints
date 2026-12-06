'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, ScaleControl } from 'react-leaflet';
import L from 'leaflet';
import { fetchLines, fetchMeta, fetchPoints } from '@/lib/data';
import type { LineInfo, Meta, PointInfo } from '@/lib/types';
import { ASSET_STYLES } from '@/lib/assets';
import { searchPoints } from '@/lib/search';
import { parseCoordinates, type LatLon } from '@/lib/geo';
import { fmtInt } from '@/lib/text';
import type { AssistantAction } from '@/lib/assistant';
import { Sidebar, BASE_COLORS, type Filters } from './Sidebar';
import { AssetCard } from './AssetCard';
import { MapControls } from './MapControls';
import { BasemapLayer } from './BasemapLayer';
import { BASEMAPS, DEFAULT_BASEMAP, FALLBACK_BASEMAP } from '@/lib/basemaps';
import { PointsCanvas, DETAIL_ZOOM } from './PointsCanvas';
import { RouteConnectors } from './RouteConnectors';
import {
  Clusters,
  CoordinatePin,
  FlyController,
  MapResize,
  MyLocation,
  NetworkLines,
  ZoomWatcher,
  type FlyRequest,
} from './MapLayers';
import { Assistant } from '@/components/assistant/Assistant';
import { OfflinePanel, offlineAsideLabel, useOfflineSummary } from './OfflinePanel';
import { CACHE_DATA } from '@/lib/offline';
import { IconAssistant, IconPanel } from '@/components/ui/Icons';
import { asset } from '@/lib/base';

const RJ_BOUNDS: [LatLon, LatLon] = [
  [-22.75, -42.75],
  [-20.95, -40.95],
];
const ALL_TYPES = Object.keys(ASSET_STYLES);

function boundsOf(points: PointInfo[]): [LatLon, LatLon] | null {
  if (!points.length) return null;
  let s = 90,
    w = 180,
    n = -90,
    e = -180;
  for (const p of points) {
    if (p.lat < s) s = p.lat;
    if (p.lat > n) n = p.lat;
    if (p.lon < w) w = p.lon;
    if (p.lon > e) e = p.lon;
  }
  return [
    [s, w],
    [n, e],
  ];
}

function useIsDesktop() {
  const [desk, setDesk] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia('(min-width: 1024px)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const h = () => setDesk(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return desk;
}

function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function MapApp() {
  const isDesktop = useIsDesktop();
  const rootRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);

  const [meta, setMeta] = useState<Meta | null>(null);
  const [points, setPoints] = useState<PointInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<Filters>({
    types: new Set(ALL_TYPES),
    bases: new Set(),
    city: '',
    feeder: '',
  });
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<PointInfo | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(isDesktop);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [zoom, setZoom] = useState(8);
  const [basemap, setBasemapState] = useState(() => {
    try {
      const saved = localStorage.getItem('iem:basemap');
      if (saved && BASEMAPS.some((b) => b.key === saved && !b.hidden)) return saved;
    } catch {
      // armazenamento indisponível
    }
    return DEFAULT_BASEMAP;
  });
  const setBasemap = useCallback((k: string) => {
    setBasemapState(k);
    try {
      localStorage.setItem('iem:basemap', k);
    } catch {
      // armazenamento indisponível
    }
  }, []);

  const [linesByBase, setLinesByBase] = useState<Record<string, LineInfo[]>>({});
  const [linesOn, setLinesOn] = useState<Record<string, boolean>>({});
  const [linesLoading, setLinesLoading] = useState<Record<string, boolean>>({});

  const [me, setMe] = useState<{ pos: LatLon; accuracy: number | null; heading: number | null } | null>(null);
  const [locating, setLocating] = useState(false);
  const [following, setFollowing] = useState(false);
  const online = useOnline();
  const [coordPin, setCoordPin] = useState<LatLon | null>(null);
  const [fly, setFly] = useState<FlyRequest | null>(null);
  const [fit, setFit] = useState<{ box: [LatLon, LatLon]; seq: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const flySeq = useRef(0);
  const packs = useOfflineSummary();

  // Service worker: guarda o app no aparelho para abrir sem internet
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register(asset('/sw.js'), { scope: asset('/') }).catch(() => {});
  }, []);

  // ------------------------------------------------------------------ dados
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [m, p] = await Promise.all([fetchMeta(), fetchPoints()]);
        if (cancelled) return;
        setMeta(m);
        setPoints(p);
        // Guarda os dados para a próxima abertura sem internet (vem do cache HTTP)
        if (typeof caches !== 'undefined') {
          caches
            .open(CACHE_DATA)
            .then(async (c) => {
              for (const u of [asset('/data/meta.json'), asset('/data/points.all.json')]) {
                if (!(await c.match(u))) await c.add(u);
              }
            })
            .catch(() => {});
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Não foi possível carregar os dados.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  // Atalho "/" para buscar
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(el.tagName)) {
        e.preventDefault();
        setSidebarOpen(true);
        setTimeout(() => searchRef.current?.focus(), 30);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  // --------------------------------------------------------------- filtros
  const feederMatch = useMemo(() => {
    const f = filters.feeder.trim().toUpperCase();
    if (!f) return null;
    const exact = points.some((p) => p.alimentador.toUpperCase() === f);
    return (p: PointInfo) => {
      const a = p.alimentador.toUpperCase();
      return exact ? a === f : a.startsWith(f);
    };
  }, [filters.feeder, points]);

  const scoped = useMemo(
    () =>
      points.filter(
        (p) =>
          (filters.bases.size === 0 || filters.bases.has(p.base)) &&
          (!filters.city || p.cidade === filters.city) &&
          (!feederMatch || feederMatch(p))
      ),
    [points, filters.bases, filters.city, feederMatch]
  );

  const typeCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of scoped) c[p.tipo] = (c[p.tipo] ?? 0) + 1;
    return c;
  }, [scoped]);

  const filtered = useMemo(() => scoped.filter((p) => filters.types.has(p.tipo)), [scoped, filters.types]);

  const cities = useMemo(() => {
    const c = new Map<string, number>();
    for (const p of points) {
      if (filters.bases.size && !filters.bases.has(p.base)) continue;
      if (p.cidade) c.set(p.cidade, (c.get(p.cidade) ?? 0) + 1);
    }
    return [...c.entries()].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  }, [points, filters.bases]);

  const feeders = useMemo(() => {
    const s = new Set<string>();
    for (const p of points) {
      if (!p.alimentador) continue;
      if (filters.bases.size && !filters.bases.has(p.base)) continue;
      if (filters.city && p.cidade !== filters.city) continue;
      s.add(p.alimentador.toUpperCase());
    }
    return [...s].sort();
  }, [points, filters.bases, filters.city]);

  // O ativo selecionado continua visível mesmo que os filtros o escondam
  const drawn = useMemo(() => {
    if (!selected || filtered.includes(selected)) return filtered;
    return [...filtered, selected];
  }, [filtered, selected]);

  const results = useMemo(() => searchPoints(points, search), [points, search]);
  const coordHit = useMemo(() => parseCoordinates(search), [search]);

  // ---------------------------------------------------------------- ações
  // No celular o cartão ocupa a parte de baixo: o ativo fica no terço superior
  const cardOffset = useCallback(
    () => (isDesktop || !map ? 0 : Math.round(map.getSize().y * 0.28)),
    [isDesktop, map]
  );

  const flyTo = useCallback((to: LatLon, z?: number, offsetY = 0) => {
    flySeq.current += 1;
    setFly({ to, zoom: z, offsetY, seq: flySeq.current });
  }, []);

  const fitTo = useCallback((box: [LatLon, LatLon] | null) => {
    if (!box) return;
    flySeq.current += 1;
    setFit({ box, seq: flySeq.current });
  }, []);

  const openPoint = useCallback(
    (p: PointInfo) => {
      setSelected(p);
      flyTo([p.lat, p.lon], Math.max(map?.getZoom() ?? 0, 17), cardOffset());
      if (!isDesktop) setSidebarOpen(false);
    },
    [flyTo, isDesktop, map, cardOffset]
  );

  // Toque direto no mapa: só desloca se o cartão for cobrir o ativo
  const pickOnMap = useCallback(
    (p: PointInfo) => {
      setSelected(p);
      if (!map || isDesktop) return;
      const pt = map.latLngToContainerPoint([p.lat, p.lon]);
      const limit = map.getSize().y * 0.3;
      if (pt.y > limit) map.panBy([0, pt.y - limit], { duration: 0.35 });
    },
    [map, isDesktop]
  );

  const openCode = useCallback(
    (code: string) => {
      const up = code.toUpperCase();
      const p = points.find((x) => x.id.toUpperCase() === up);
      if (p) openPoint(p);
      else setToast(`O ativo ${code} não está nas bases carregadas.`);
    },
    [points, openPoint]
  );

  const goCoords = useCallback(
    (pos: LatLon) => {
      setCoordPin(pos);
      flyTo(pos, 17);
      if (!isDesktop) setSidebarOpen(false);
    },
    [flyTo, isDesktop]
  );

  // GPS: acompanha a posição continuamente (funciona sem internet, pelo GPS
  // do aparelho). No modo "seguir", o mapa fica centralizado em você.
  const watchRef = useRef<number | null>(null);
  const gotFix = useRef(false);
  const wantFly = useRef(false);
  const flying = useRef(false);
  // Voo até a posição: o modo seguir não interrompe a animação
  const flyToMe = useCallback(
    (p: LatLon) => {
      flying.current = true;
      map?.once('moveend', () => {
        flying.current = false;
      });
      flyTo(p, Math.max(map?.getZoom() ?? 0, 16));
    },
    [flyTo, map]
  );
  const locate = useCallback(
    (opts: { fly?: boolean } = { fly: true }) => {
      if (!('geolocation' in navigator)) {
        setToast('Este navegador não oferece localização por GPS.');
        return;
      }
      if (opts.fly) {
        setFollowing(true);
        wantFly.current = true;
        if (me) {
          wantFly.current = false;
          flyToMe(me.pos);
        }
      }
      if (watchRef.current !== null) return;
      setLocating(true);
      gotFix.current = false;
      const slow = setTimeout(() => {
        if (!gotFix.current) setToast('Procurando sinal de GPS… Em área aberta a posição aparece mais rápido.');
      }, 5000);
      watchRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          clearTimeout(slow);
          gotFix.current = true;
          const p: LatLon = [pos.coords.latitude, pos.coords.longitude];
          setMe({
            pos: p,
            accuracy: pos.coords.accuracy ?? null,
            heading: Number.isFinite(pos.coords.heading) && (pos.coords.speed ?? 0) > 0.5 ? pos.coords.heading : null,
          });
          setLocating(false);
          if (wantFly.current) {
            wantFly.current = false;
            flyToMe(p);
          }
        },
        (err) => {
          if (gotFix.current && err.code !== err.PERMISSION_DENIED) return;
          clearTimeout(slow);
          setLocating(false);
          setFollowing(false);
          if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
          watchRef.current = null;
          setToast(
            err.code === err.PERMISSION_DENIED
              ? 'Localização bloqueada. Libere o acesso à localização nas configurações do navegador.'
              : 'Não foi possível obter sinal de GPS agora. Tente novamente em área aberta.'
          );
        },
        { enableHighAccuracy: true, timeout: 30000, maximumAge: 10000 }
      );
    },
    [flyToMe, me]
  );

  useEffect(
    () => () => {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    },
    []
  );

  // Seguir: recentraliza a cada nova posição; arrastar o mapa pausa o modo
  useEffect(() => {
    if (!map || !following || !me || wantFly.current || flying.current) return;
    map.panTo(me.pos, { animate: true, duration: 0.5 });
  }, [map, following, me]);
  useEffect(() => {
    if (!map) return;
    const stop = () => setFollowing(false);
    map.on('dragstart', stop);
    return () => {
      map.off('dragstart', stop);
    };
  }, [map]);

  const applyFilter = useCallback(
    (f: { tipo?: string; cidade?: string; base?: string; feeder?: string }) => {
      const next: Filters = {
        types: f.tipo ? new Set([f.tipo]) : new Set(ALL_TYPES),
        bases: f.base ? new Set([f.base]) : new Set(),
        city: f.cidade ?? '',
        feeder: f.feeder ?? '',
      };
      setFilters(next);
      const subset = points.filter(
        (p) =>
          next.types.has(p.tipo) &&
          (!f.base || p.base === f.base) &&
          (!f.cidade || p.cidade === f.cidade) &&
          (!f.feeder || p.alimentador.toUpperCase() === f.feeder)
      );
      fitTo(boundsOf(subset));
      setToast(`${fmtInt(subset.length)} ativos no mapa com o novo filtro.`);
    },
    [points, fitTo]
  );

  const onAssistantAction = useCallback(
    (a: AssistantAction) => {
      if (a.kind === 'select') openPoint(a.point);
      else if (a.kind === 'locate') locate({ fly: false });
      else if (a.kind === 'coords') goCoords(a.pos);
      else if (a.kind === 'filter') applyFilter(a.filter);
    },
    [openPoint, locate, goCoords, applyFilter]
  );

  const toggleLines = useCallback(
    async (slug: string) => {
      if (linesOn[slug]) {
        setLinesOn((s) => ({ ...s, [slug]: false }));
        return;
      }
      if (!linesByBase[slug]) {
        setLinesLoading((s) => ({ ...s, [slug]: true }));
        try {
          const lines = await fetchLines(slug);
          setLinesByBase((s) => ({ ...s, [slug]: lines }));
        } catch {
          setToast('Não foi possível carregar a rede dessa base.');
          setLinesLoading((s) => ({ ...s, [slug]: false }));
          return;
        }
        setLinesLoading((s) => ({ ...s, [slug]: false }));
      }
      setLinesOn((s) => ({ ...s, [slug]: true }));
    },
    [linesOn, linesByBase]
  );

  const deselect = useCallback(() => {
    setSelected(null);
    setCoordPin(null);
  }, []);

  const tiles = BASEMAPS.find((b) => b.key === basemap) ?? BASEMAPS[0];
  const onBasemapFail = useCallback(() => {
    setBasemapState(FALLBACK_BASEMAP);
    setToast(
      navigator.onLine
        ? 'O mapa detalhado não respondeu. Mostrando o mapa simples por enquanto.'
        : 'Sem internet e sem mapa salvo desta área. Os ativos e o GPS continuam funcionando; baixe a base em "Uso sem internet".'
    );
  }, []);
  const showCard = selected !== null;

  return (
    <main ref={rootRef} className="flex h-full w-full flex-col bg-canvas">
      {/* Cabeçalho */}
      <header className="relative z-[1700] flex h-14 shrink-0 items-center gap-2 bg-brand px-2 text-white shadow-[0_1px_0_rgba(255,255,255,0.08)] sm:px-3">
        <button
          onClick={() => setSidebarOpen((o) => !o)}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white/85 hover:bg-white/10 hover:text-white"
          aria-label={sidebarOpen ? 'Recolher painel de busca' : 'Abrir painel de busca'}
          aria-expanded={sidebarOpen}
          title="Busca e filtros"
        >
          <IconPanel size={20} />
        </button>
        <a href="./" className="flex min-w-0 items-center gap-2.5" aria-label="Indica Electric Map, início">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset('/brand/iem-icon-white.svg')} alt="" className="h-9 w-9 shrink-0" />
          <span className="min-w-0 leading-none">
            <span className="block truncate text-[16px] font-semibold tracking-[-0.01em]">Indica Electric Map</span>
            <span className="mt-1 block truncate text-[11.5px] text-white/65">Rede elétrica do Rio de Janeiro</span>
          </span>
        </a>
        <div className="flex-1" />
        {!online && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="flex h-8 items-center gap-1.5 rounded-full bg-amber px-3 text-xs font-semibold text-ink"
            title="Sem conexão: usando dados salvos no aparelho"
          >
            <span className="h-2 w-2 rounded-full bg-ink/70" aria-hidden />
            Offline
          </button>
        )}
        {meta && online && (
          <p className="hidden text-right text-xs leading-tight text-white/70 md:block">
            <span className="block text-[13px] font-semibold text-white">{fmtInt(meta.totalPoints)} ativos</span>
            {meta.bases.length} bases operacionais
          </p>
        )}
        <button
          onClick={() => setAssistantOpen((o) => !o)}
          aria-pressed={assistantOpen}
          className="ml-2 flex h-10 items-center gap-2 rounded-xl bg-white px-3 text-[13.5px] font-semibold text-brand shadow-sm hover:bg-signal-soft"
        >
          <IconAssistant size={18} />
          <span className="hidden sm:inline">Assistente</span>
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {/* Painel lateral */}
        {!isDesktop && sidebarOpen && (
          <button
            className="absolute inset-0 z-[1500] bg-ink/30"
            aria-label="Fechar painel"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <div
          className={
            isDesktop
              ? `shrink-0 overflow-hidden border-r border-line transition-[width] duration-200 ${sidebarOpen ? 'w-[340px]' : 'w-0'}`
              : `absolute inset-y-0 left-0 z-[1550] w-[min(92vw,380px)] shadow-2xl transition-transform duration-200 ${
                  sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                }`
          }
        >
          <div className="h-full w-[340px] max-w-full lg:w-[340px]" style={isDesktop ? undefined : { width: '100%' }}>
            <Sidebar
              meta={meta}
              loading={loading}
              error={error}
              filters={filters}
              setFilters={setFilters}
              typeCounts={typeCounts}
              cities={cities}
              feeders={feeders}
              shownCount={filtered.length}
              totalCount={points.length}
              search={search}
              setSearch={setSearch}
              results={results}
              coordHit={coordHit}
              onPick={openPoint}
              onGoCoords={goCoords}
              linesOn={linesOn}
              linesLoading={linesLoading}
              toggleLines={toggleLines}
              onClose={() => setSidebarOpen(false)}
              searchRef={searchRef}
              offlineLabel={offlineAsideLabel(packs, meta?.bases.length ?? 5)}
              offlineOpen={!isDesktop && Object.keys(packs).length === 0}
              offline={
                meta ? <OfflinePanel meta={meta} points={points} online={online} onToast={setToast} /> : null
              }
            />
          </div>
        </div>

        {/* Mapa */}
        <div className="relative min-w-0 flex-1">
          <MapContainer
            ref={setMap}
            bounds={RJ_BOUNDS}
            minZoom={6}
            maxZoom={20}
            zoomControl={false}
            attributionControl
            className="h-full w-full"
            worldCopyJump={false}
          >
            <BasemapLayer basemap={tiles} onFail={onBasemapFail} />
            <ScaleControl position="bottomleft" imperial={false} />
            {Object.entries(linesByBase).map(([slug, lines]) =>
              linesOn[slug] ? <NetworkLines key={slug} lines={lines} color={BASE_COLORS[slug] ?? '#1f6feb'} /> : null
            )}
            {!loading && !error && (
              <>
                <Clusters points={filtered} />
                <RouteConnectors points={filtered} />
                <PointsCanvas
                  points={drawn}
                  selectedIdx={selected?.idx ?? null}
                  onPick={pickOnMap}
                  onEmpty={deselect}
                />
              </>
            )}
            {me && <MyLocation pos={me.pos} accuracy={me.accuracy} heading={me.heading} />}
            {coordPin && <CoordinatePin pos={coordPin} />}
            <FlyController request={fly} bounds={fit} />
            <ZoomWatcher onZoom={setZoom} />
            <MapResize deps={[sidebarOpen, isDesktop]} />
          </MapContainer>

          <MapControls
            map={map}
            basemap={basemap}
            setBasemap={setBasemap}
            onLocate={() => (following ? setFollowing(false) : locate({ fly: true }))}
            locating={locating}
            following={following}
            onHome={() => fitTo(boundsOf(filtered) ?? RJ_BOUNDS)}
            fullscreenTarget={() => rootRef.current}
          />

          {/* Dica de zoom na visão agrupada */}
          {!loading && !error && zoom < DETAIL_ZOOM && !showCard && (
            <div className="pointer-events-none absolute left-1/2 top-3 z-[900] -translate-x-1/2">
              <p className="iem-float whitespace-nowrap px-3.5 py-2 text-[12.5px] text-ink-2">
                Aproxime o mapa para ver cada ativo com seu símbolo
              </p>
            </div>
          )}

          {loading && (
            <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-paper/60 backdrop-blur-[2px]">
              <div className="iem-float flex items-center gap-3 px-4 py-3">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-signal border-t-transparent" />
                <span className="text-[13px] text-ink-2">Carregando os ativos da rede…</span>
              </div>
            </div>
          )}

          {/* Cartão do ativo */}
          {selected && (
            <div
              className={
                isDesktop
                  ? 'pointer-events-none absolute bottom-3 left-3 top-3 z-[1100] flex w-[360px] items-start'
                  : 'pointer-events-none absolute inset-x-0 bottom-0 z-[1100] flex max-h-[72%] items-end p-2'
              }
            >
              <div className="pointer-events-auto flex max-h-full w-full">
                <AssetCard
                  key={selected.idx}
                  point={selected}
                  me={me?.pos ?? null}
                  onClose={deselect}
                  onOpenCode={openCode}
                  onShowFeeder={(f) => applyFilter({ feeder: f.toUpperCase() })}
                  onRequestLocation={() => locate({ fly: false })}
                  online={online}
                />
              </div>
            </div>
          )}

          <Assistant
            open={assistantOpen}
            onClose={() => setAssistantOpen(false)}
            points={points}
            meta={meta}
            me={me?.pos ?? null}
            selected={selected}
            onAction={onAssistantAction}
          />

          {toast && (
            <div className="pointer-events-none absolute bottom-10 left-1/2 z-[1650] -translate-x-1/2 px-3">
              <p role="status" className="iem-rise rounded-xl bg-ink px-4 py-2.5 text-[13px] text-white shadow-lg">
                {toast}
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default MapApp;
