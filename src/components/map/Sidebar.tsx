'use client';

import { useMemo } from 'react';
import type { LineInfo, Meta, PointInfo, TypeMeta } from '@/lib/types';

interface SidebarProps {
  meta: Meta | null;
  loading: boolean;
  error: string | null;
  visibleTypes: Set<string>;
  setVisibleTypes: (s: Set<string>) => void;
  search: string;
  setSearch: (s: string) => void;
  searchResults: PointInfo[];
  filteredCount: number;
  totalCount: number;
  linesByBase: Record<string, LineInfo[]>;
  linesLoading: Record<string, boolean>;
  toggleLines: (slug: string) => void;
  showAllLines: boolean;
  setShowAllLines: (b: boolean) => void;
  selected: PointInfo | null;
  onSelect: (p: PointInfo) => void;
  onLocate: () => void;
  locating: boolean;
}

export function Sidebar(props: SidebarProps) {
  const { meta, loading, error, search, setSearch, filteredCount, totalCount } = props;
  const sortedTypes = useMemo(
    () => (meta ? Object.values(meta.types).sort((a, b) => a.order - b.order) : []),
    [meta]
  );
  const sortedCities = useMemo(
    () =>
      meta
        ? Object.entries(meta.countsByCity).sort((a, b) => b[1] - a[1])
        : [],
    [meta]
  );
  const typesMap: Record<string, TypeMeta> = meta?.types || {};

  const toggleType = (key: string) => {
    const next = new Set(props.visibleTypes);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    props.setVisibleTypes(next);
  };

  const toggleAllTypes = (on: boolean) => {
    if (!meta) return;
    props.setVisibleTypes(on ? new Set(Object.keys(meta.types)) : new Set());
  };

  const results = props.searchResults;
  const showResults = search.trim().length > 0;

  return (
    <aside className="flex h-full w-full shrink-0 flex-col border-b border-zinc-200 bg-white lg:w-80 lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-900 px-4 py-3">
        <div className="flex items-center gap-2">
          <img src="/ícone.png" alt="" className="h-7 w-7 shrink-0 rounded object-contain bg-zinc-800 p-0.5" />
          <div>
            <h1 className="text-sm font-bold uppercase tracking-wide text-zinc-100">
              NEP — Neo Eletric Points
            </h1>
            <p className="text-[11px] text-zinc-400">
              Pontos elétricos · RJ
            </p>
          </div>
        </div>
        <span className="rounded bg-blue-600 px-2 py-1 text-[10px] font-bold text-white">
          {meta ? `${meta.bases.length} bases` : '—'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {loading && (
          <div className="py-8 text-center text-sm text-zinc-500">
            Carregando dados…
          </div>
        )}
        {!loading && error && (
          <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {!loading && !error && meta && (
          <>
            {/* Search */}
            <div className="mb-3">
              <div className="relative">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar código, nome, cidade, alimentador…"
                  className="w-full rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-800 outline-none placeholder:text-zinc-400 focus:border-blue-500"
                />
                {showResults && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded border border-zinc-200 bg-white shadow-lg">
                    {results.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-zinc-500">
                        Nenhum ponto encontrado para “{search}”.
                      </div>
                    ) : (
                      results.map((r) => {
                        const t = typesMap[r.tipo] || typesMap.ponto;
                        return (
                          <button
                            key={r.id + r.lat + r.lon}
                            onClick={() => {
                              props.onSelect(r);
                              setSearch('');
                            }}
                            className="flex w-full items-center gap-2 border-b border-zinc-100 px-3 py-2 text-left hover:bg-blue-50"
                          >
                            <span
                              className="inline-block h-3 w-3 shrink-0 rounded-full"
                              style={{ background: t.color }}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-bold text-zinc-800">
                                {r.id || r.nome}
                              </span>
                              <span className="block truncate text-[11px] text-zinc-500">
                                {r.nome !== r.id ? r.nome + ' · ' : ''}
                                {t.label} · {r.cidade}
                              </span>
                            </span>
                            <span className="shrink-0 text-[10px] text-zinc-400">
                              {r.base}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
              <p className="mt-1 text-[11px] text-zinc-400">
                {filteredCount.toLocaleString('pt-BR')} de {totalCount.toLocaleString('pt-BR')} pontos
              </p>
            </div>

            {/* Summary */}
            <div className="mb-3 grid grid-cols-2 gap-2">
              <div className="rounded border border-zinc-200 bg-zinc-50 p-2">
                <div className="text-lg font-bold text-zinc-800">
                  {totalCount.toLocaleString('pt-BR')}
                </div>
                <div className="text-[10px] uppercase text-zinc-500">Pontos</div>
              </div>
              <div className="rounded border border-zinc-200 bg-zinc-50 p-2">
                <div className="text-lg font-bold text-zinc-800">
                  {meta.totalLines.toLocaleString('pt-BR')}
                </div>
                <div className="text-[10px] uppercase text-zinc-500">Linhas</div>
              </div>
            </div>

            {/* Bases */}
            <section className="mb-3">
              <h2 className="mb-1 text-xs font-bold uppercase text-zinc-500">Bases</h2>
              <div className="flex flex-wrap gap-1.5">
                {meta.bases.map((b) => (
                  <button
                    key={b.slug}
                    onClick={() => props.toggleLines(b.slug)}
                    title={`Linhas de ${b.name}`}
                    className="flex items-center gap-1.5 rounded border border-zinc-300 px-2 py-1 text-[11px] text-zinc-700 hover:bg-zinc-100"
                  >
                    {props.linesByBase[b.slug] ? '✓' : props.linesLoading[b.slug] ? '…' : ''}
                    {b.name}
                  </button>
                ))}
              </div>
              <label className="mt-2 flex items-center gap-2 text-xs text-zinc-700">
                <input
                  type="checkbox"
                  checked={props.showAllLines}
                  onChange={(e) => props.setShowAllLines(e.target.checked)}
                />
                Exibir linhas carregadas
              </label>
            </section>

            {/* Types / Legend */}
            <section className="mb-3">
              <div className="mb-1 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase text-zinc-500">Tipos visíveis</h2>
                <div className="flex gap-2 text-[10px] font-semibold">
                  <button className="text-blue-600 hover:underline" onClick={() => toggleAllTypes(true)}>
                    Todos
                  </button>
                  <button className="text-blue-600 hover:underline" onClick={() => toggleAllTypes(false)}>
                    Nenhum
                  </button>
                </div>
              </div>
              <div className="max-h-52 space-y-0.5 overflow-y-auto pr-1">
                {sortedTypes.map((t) => {
                  const on = props.visibleTypes.has(t.key);
                  return (
                    <label
                      key={t.key}
                      className={`flex w-full cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-xs hover:bg-zinc-50 ${on ? '' : 'opacity-40'}`}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => toggleType(t.key)}
                        className="accent-blue-600"
                      />
                      <span
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: t.color }}
                      />
                      <span className="flex-1 truncate text-zinc-700">{t.label}</span>
                      <span className="shrink-0 text-[10px] text-zinc-400">
                        {meta.countsByType[t.key]?.toLocaleString('pt-BR')}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>

            {/* Cities */}
            <section className="mb-3">
              <h2 className="mb-1 text-xs font-bold uppercase text-zinc-500">
                Cidades <span className="font-normal normal-case text-zinc-400">({sortedCities.length})</span>
              </h2>
              <div className="max-h-40 space-y-0.5 overflow-y-auto pr-1">
                {sortedCities.map(([city, count]) => (
                  <div key={city} className="flex items-center justify-between px-1 py-0.5 text-xs">
                    <span className="truncate text-zinc-700">{city}</span>
                    <span className="shrink-0 text-[10px] text-zinc-400">
                      {count.toLocaleString('pt-BR')}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Geolocation */}
            <section className="mb-3 rounded border border-zinc-200 bg-zinc-50 p-2">
              <button
                onClick={props.onLocate}
                disabled={props.locating}
                className="w-full rounded bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {props.locating ? 'Localizando…' : 'Usar minha localização'}
              </button>
              <p className="mt-1 text-[10px] text-zinc-400">
                Define a origem das rotas para os pontos.
              </p>
            </section>
          </>
        )}
      </div>
    </aside>
  );
}
