'use client';

import { useMemo } from 'react';
import type { LineInfo, Meta, PointInfo, TypeMeta } from '@/lib/types';
import { shapeForType } from '@/lib/shapes';

function Swatch({ color, shape }: { color: string; shape: string }) {
  return (
    <span
      className={`nep-swatch ${shape === 'circle' ? '' : `nep-swatch--${shape}`}`}
      style={{ background: color, width: '0.75rem', height: '0.75rem' }}
      aria-hidden
    />
  );
}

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
  onClose: () => void;
}

function StatCard({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface-2 p-3 text-center transition-colors hover:bg-surface">
      <div className="text-2xl font-bold text-foreground">{value.toLocaleString('pt-BR')}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-2">{label}</div>
    </div>
  );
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
    <aside className="flex h-full w-full shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-xl lg:w-80">
      <div className="flex items-center justify-end gap-1.5 border-b border-border bg-surface-2 px-2 py-1.5">
          <button
            onClick={props.onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted-2 transition-colors hover:bg-accent/10 hover:text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
            aria-label="Ocultar barra lateral"
            title="Ocultar barra lateral"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {loading && (
          <div className="flex items-center gap-2 py-8 text-center text-sm text-muted">
            <svg
              className="h-3.5 w-3.5 animate-spin"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-30" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path
                className="opacity-70"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
            Carregando dados…
          </div>
        )}
        {!loading && error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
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
                  className="peer w-full rounded-lg border border-border bg-surface-2 px-3 py-2 pl-9 text-sm text-foreground placeholder-muted-2 outline-none transition-colors focus:border-accent focus:bg-surface"
                />
                <svg
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted peer-focus:text-accent"
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="15.636" y2="15.636" />
                </svg>
                {showResults && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-lg border border-border bg-surface-2 shadow-xl">
                    {results.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-muted-2">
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
                            className="flex w-full items-center gap-2 border-b border-border/50 px-3 py-2 text-left text-sm text-foreground transition-colors last:border-0 hover:bg-accent/10"
                          >
                            <Swatch color={t.color} shape={shapeForType(t.key)} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-bold text-foreground">
                                {r.id || r.nome}
                              </span>
                              <span className="block truncate text-[11px] text-muted-2">
                                {r.nome !== r.id ? r.nome + ' · ' : ''}
                                {t.label} · {r.cidade}
                              </span>
                            </span>
                            <span className="shrink-0 text-[10px] text-muted-2">{r.base}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
              <p className="mt-1 text-[11px] text-muted-2">
                {filteredCount.toLocaleString('pt-BR')} de {totalCount.toLocaleString('pt-BR')} pontos
              </p>
            </div>

            {/* Summary */}
            <div className="mb-3 grid grid-cols-2 gap-2">
              <StatCard value={totalCount} label="Pontos" />
              <StatCard value={meta.totalLines} label="Linhas" />
            </div>

            {/* Bases */}
            <section className="mb-3">
              <h2 className="mb-1 text-xs font-bold uppercase tracking-wider text-muted-2">
                Bases
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {meta.bases.map((b) => {
                  const active = props.linesByBase[b.slug];
                  return (
                    <button
                      key={b.slug}
                      onClick={() => props.toggleLines(b.slug)}
                      title={`Linhas de ${b.name}`}
                      className={`inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-foreground transition-all duration-200 hover:border-accent hover:bg-accent/10 hover:text-accent focus:outline-none focus:ring-1 focus:ring-accent ${
                        active ? 'border-accent bg-accent/10 text-accent' : ''
                      }`}
                    >
                      {active ? '✓' : props.linesLoading[b.slug] ? '…' : ''}
                      {b.name}
                    </button>
                  );
                })}
              </div>
              <label className="mt-2 flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={props.showAllLines}
                  onChange={(e) => props.setShowAllLines(e.target.checked)}
                  className="h-3.5 w-3.5 accent-accent"
                />
                Exibir linhas carregadas
              </label>
            </section>

            {/* Types / Legend */}
            <section className="mb-3">
              <div className="mb-1 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-2">
                  Tipos visíveis
                </h2>
                <div className="flex gap-2 text-[10px] font-semibold">
                  <button
                    className="text-accent hover:underline"
                    onClick={() => toggleAllTypes(true)}
                  >
                    Todos
                  </button>
                  <button
                    className="text-accent hover:underline"
                    onClick={() => toggleAllTypes(false)}
                  >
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
                      className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-xs text-foreground transition-colors hover:bg-accent/10 ${
                        on ? '' : 'opacity-45'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => toggleType(t.key)}
                        className="h-3.5 w-3.5 accent-accent"
                      />
                      <Swatch color={t.color} shape={shapeForType(t.key)} />
                      <span className="flex-1 truncate">{t.label}</span>
                      <span className="shrink-0 text-[10px] text-muted-2">
                        {meta.countsByType[t.key]?.toLocaleString('pt-BR')}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>

            {/* Cities */}
            <section className="mb-3">
              <h2 className="mb-1 text-xs font-bold uppercase tracking-wider text-muted-2">
                Cidades <span className="font-normal normal-case text-muted-2">({sortedCities.length})</span>
              </h2>
              <div className="max-h-40 space-y-0.5 overflow-y-auto pr-1">
                {sortedCities.map(([city, count]) => (
                  <div
                    key={city}
                    className="flex items-center justify-between rounded-lg px-1.5 py-0.5 text-xs text-foreground"
                  >
                    <span className="truncate text-muted-2">{city}</span>
                    <span className="shrink-0 text-[10px] text-muted-2">
                      {count.toLocaleString('pt-BR')}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Geolocation */}
            <section className="mb-3 rounded-xl border border-border bg-surface-2 p-3 transition-colors hover:bg-surface">
              <button
                onClick={props.onLocate}
                disabled={props.locating}
                className="w-full rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-600 disabled:opacity-50"
              >
                {props.locating ? 'Localizando…' : 'Usar minha localização'}
              </button>
              <p className="mt-1 text-[11px] text-muted-2">
                Define a origem das rotas para os pontos.
              </p>
            </section>
          </>
        )}
      </div>
    </aside>
  );
}
