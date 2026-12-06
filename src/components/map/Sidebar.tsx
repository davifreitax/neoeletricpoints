'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Meta, PointInfo } from '@/lib/types';
import { ASSET_STYLES, FAMILY_LABEL, FAMILY_ORDER, assetStyle } from '@/lib/assets';
import { fmtInt } from '@/lib/text';
import type { LatLon } from '@/lib/geo';
import { baseName } from '@/lib/attrs';
import { AssetIcon } from '@/components/ui/AssetIcon';
import { IconChevronDown, IconClose, IconPin, IconSearch } from '@/components/ui/Icons';

export interface Filters {
  types: Set<string>;
  bases: Set<string>;
  city: string;
  feeder: string;
}

export const BASE_COLORS: Record<string, string> = {
  campos: '#1f6feb',
  cantagalo: '#0e7490',
  itaperuna: '#6d28d9',
  macae: '#b45309',
  padua: '#be185d',
};

interface SidebarProps {
  meta: Meta | null;
  loading: boolean;
  error: string | null;
  filters: Filters;
  setFilters: (f: Filters) => void;
  typeCounts: Record<string, number>;
  cities: [string, number][];
  feeders: string[];
  shownCount: number;
  totalCount: number;
  search: string;
  setSearch: (s: string) => void;
  results: PointInfo[];
  coordHit: LatLon | null;
  onPick: (p: PointInfo) => void;
  onGoCoords: (pos: LatLon) => void;
  linesOn: Record<string, boolean>;
  linesLoading: Record<string, boolean>;
  toggleLines: (slug: string) => void;
  onClose: () => void;
  searchRef: React.RefObject<HTMLInputElement | null>;
  offline: React.ReactNode;
  offlineLabel: string;
  offlineOpen: boolean;
}

function Section({
  title,
  aside,
  children,
  defaultOpen = true,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-t border-line-soft px-4 py-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1.5 text-[13px] font-semibold text-ink"
          aria-expanded={open}
        >
          <IconChevronDown size={14} className={`text-muted transition-transform ${open ? '' : '-rotate-90'}`} />
          {title}
        </button>
        {aside}
      </div>
      {open && children}
    </section>
  );
}

export function Sidebar({ searchRef, ...props }: SidebarProps) {
  const { meta, loading, error, filters, setFilters, search, results } = props;
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const searching = search.trim().length >= 2 || props.coordHit !== null;

  const setSearch = (v: string) => {
    setActive(0);
    props.setSearch(v);
  };

  const families = useMemo(
    () =>
      FAMILY_ORDER.map((f) => ({
        family: f,
        types: Object.values(ASSET_STYLES).filter((t) => t.family === f),
      })),
    []
  );

  const toggleType = (key: string) => {
    const next = new Set(filters.types);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setFilters({ ...filters, types: next });
  };
  const setFamily = (keys: string[], on: boolean) => {
    const next = new Set(filters.types);
    keys.forEach((k) => (on ? next.add(k) : next.delete(k)));
    setFilters({ ...filters, types: next });
  };
  const toggleBase = (uot: string) => {
    const next = new Set(filters.bases);
    if (next.has(uot)) next.delete(uot);
    else next.add(uot);
    setFilters({ ...filters, bases: next });
  };

  const allTypes = Object.keys(ASSET_STYLES);
  const filtersActive =
    filters.types.size !== allTypes.length || filters.bases.size > 0 || !!filters.city || !!filters.feeder;
  const clearFilters = () =>
    setFilters({ types: new Set(allTypes), bases: new Set(), city: '', feeder: '' });

  const onKeyDown = (e: React.KeyboardEvent) => {
    const n = results.length + (props.coordHit ? 1 : 0);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, n - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (props.coordHit && active === 0) props.onGoCoords(props.coordHit);
      else {
        const r = results[active - (props.coordHit ? 1 : 0)];
        if (r) props.onPick(r);
      }
    } else if (e.key === 'Escape') {
      setSearch('');
    }
  };

  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  return (
    <aside className="flex h-full w-full flex-col bg-paper">
      {/* Busca */}
      <div className="px-4 pb-3 pt-4">
        <div className="mb-3 flex items-center justify-between lg:hidden">
          <span className="text-[15px] font-semibold">Buscar e filtrar</span>
          <button onClick={props.onClose} className="iem-ctrl rounded-lg" aria-label="Fechar painel">
            <IconClose />
          </button>
        </div>
        <label className="group relative block">
          <span className="sr-only">Buscar ativo</span>
          <IconSearch
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-signal"
          />
          <input
            ref={searchRef}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Código, alimentador ou cidade"
            autoComplete="off"
            spellCheck={false}
            className="h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-10 text-[14px] text-ink outline-none transition-colors placeholder:text-muted focus:border-signal focus:bg-paper focus:ring-4 focus:ring-signal/10"
          />
          {search ? (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:bg-line-soft hover:text-ink"
              aria-label="Limpar busca"
            >
              <IconClose size={15} />
            </button>
          ) : (
            <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-paper px-1.5 text-[11px] text-muted lg:block">
              /
            </kbd>
          )}
        </label>
        {!searching && !search && (
          <p className="mt-1.5 text-[11.5px] text-muted">Também aceita coordenadas, como -21.54, -42.18</p>
        )}
        {!searching && (
          <p className="mt-2 text-xs text-muted">
            {loading ? (
              'Carregando ativos…'
            ) : (
              <>
                <strong className="font-semibold text-ink">{fmtInt(props.shownCount)}</strong> de{' '}
                {fmtInt(props.totalCount)} ativos no mapa
                {filtersActive && (
                  <button onClick={clearFilters} className="ml-2 font-medium text-signal hover:underline">
                    Limpar filtros
                  </button>
                )}
              </>
            )}
          </p>
        )}
      </div>

      <div ref={listRef} className="iem-scroll min-h-0 flex-1 overflow-y-auto">
        {error && (
          <div className="mx-4 rounded-xl border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
            {error} Verifique se a pasta <code>data</code> foi enviada ao servidor e recarregue a página.
          </div>
        )}

        {/* Resultados de busca */}
        {searching && (
          <div className="pb-4">
            <p className="px-4 pb-2 text-xs text-muted">
              {results.length === 0 && !props.coordHit
                ? `Nenhum ativo encontrado para "${search}". Tente o código completo, um alimentador (ex.: VAS02) ou uma cidade.`
                : results.length >= 60
                  ? 'Mostrando os 60 primeiros resultados'
                  : `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'}`}
            </p>
            <ul role="listbox" aria-label="Resultados da busca">
              {props.coordHit && (
                <li>
                  <button
                    data-i={0}
                    onClick={() => props.onGoCoords(props.coordHit!)}
                    onMouseEnter={() => setActive(0)}
                    className={`flex w-full items-center gap-3 px-4 py-2.5 text-left ${active === 0 ? 'bg-signal-soft' : ''}`}
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-white">
                      <IconPin size={15} />
                    </span>
                    <span>
                      <span className="block text-[13px] font-semibold text-ink">Ir para a coordenada</span>
                      <span className="block text-xs text-muted">
                        {props.coordHit[0].toFixed(6)}, {props.coordHit[1].toFixed(6)}
                      </span>
                    </span>
                  </button>
                </li>
              )}
              {results.map((r, i) => {
                const n = i + (props.coordHit ? 1 : 0);
                const st = assetStyle(r.tipo);
                return (
                  <li key={r.idx}>
                    <button
                      data-i={n}
                      onClick={() => props.onPick(r)}
                      onMouseEnter={() => setActive(n)}
                      className={`flex w-full items-center gap-3 px-4 py-2 text-left ${active === n ? 'bg-signal-soft' : ''}`}
                    >
                      <AssetIcon tipo={r.tipo} size={26} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-ink">{r.id || r.nome}</span>
                        <span className="block truncate text-xs text-muted">
                          {st.label}
                          {r.cidade ? `, ${r.cidade}` : ''}
                        </span>
                      </span>
                      {r.alimentador && (
                        <span className="shrink-0 rounded-md bg-canvas px-1.5 py-0.5 text-[11px] font-medium text-ink-2">
                          {r.alimentador}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Filtros */}
        {!searching && meta && (
          <>
            <Section
              title="Uso sem internet"
              defaultOpen={props.offlineOpen}
              aside={<span className="text-xs text-muted">{props.offlineLabel}</span>}
            >
              {props.offline}
            </Section>

            <Section
              title="Tipos de ativo"
              aside={
                <div className="flex gap-3 text-xs font-medium">
                  <button className="text-signal hover:underline" onClick={() => setFamily(allTypes, true)}>
                    Todos
                  </button>
                  <button className="text-signal hover:underline" onClick={() => setFamily(allTypes, false)}>
                    Nenhum
                  </button>
                </div>
              }
            >
              <div className="space-y-3">
                {families.map(({ family, types }) => {
                  const keys = types.map((t) => t.key);
                  const on = keys.filter((k) => filters.types.has(k)).length;
                  return (
                    <div key={family}>
                      <label className="mb-1 flex cursor-pointer items-center gap-2 text-xs font-medium text-muted">
                        <input
                          type="checkbox"
                          className="iem-check"
                          checked={on === keys.length}
                          ref={(el) => {
                            if (el) el.indeterminate = on > 0 && on < keys.length;
                          }}
                          onChange={(e) => setFamily(keys, e.target.checked)}
                        />
                        {FAMILY_LABEL[family]}
                      </label>
                      <ul className="ml-1 border-l border-line-soft pl-3">
                        {types.map((t) => {
                          const checked = filters.types.has(t.key);
                          const count = props.typeCounts[t.key] ?? 0;
                          return (
                            <li key={t.key}>
                              <label
                                className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-canvas ${checked ? '' : 'opacity-50'}`}
                                title={t.hint}
                              >
                                <input
                                  type="checkbox"
                                  className="iem-check"
                                  checked={checked}
                                  onChange={() => toggleType(t.key)}
                                />
                                <AssetIcon tipo={t.key} size={22} />
                                <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{t.label}</span>
                                <span className="shrink-0 text-xs tabular-nums text-muted">{fmtInt(count)}</span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </Section>

            <Section title="Base operacional">
              <div className="flex flex-wrap gap-1.5">
                {meta.bases.map((b) => {
                  const on = filters.bases.has(b.uot);
                  return (
                    <button
                      key={b.uot}
                      onClick={() => toggleBase(b.uot)}
                      aria-pressed={on}
                      className={`rounded-lg border px-2.5 py-1.5 text-[13px] transition-colors ${
                        on
                          ? 'border-brand bg-brand text-white'
                          : 'border-line bg-paper text-ink hover:border-signal hover:text-brand'
                      }`}
                    >
                      {baseName(b.uot)}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-muted">
                {filters.bases.size === 0 ? 'Todas as bases estão no mapa.' : 'Mostrando só as bases marcadas.'}
              </p>
            </Section>

            <Section title="Cidade e alimentador">
              <div className="space-y-2.5">
                <label className="block">
                  <span className="mb-1 block text-xs text-muted">Cidade</span>
                  <select
                    value={filters.city}
                    onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                    className="h-9 w-full rounded-lg border border-line bg-paper px-2.5 text-[13px] text-ink outline-none focus:border-signal"
                  >
                    <option value="">Todas as cidades</option>
                    {props.cities.map(([c, n]) => (
                      <option key={c} value={c}>
                        {c} ({fmtInt(n)})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-muted">Alimentador</span>
                  <div className="relative">
                    <input
                      list="iem-feeders"
                      value={filters.feeder}
                      onChange={(e) => setFilters({ ...filters, feeder: e.target.value.toUpperCase() })}
                      placeholder="Ex.: VAS02"
                      className="h-9 w-full rounded-lg border border-line bg-paper px-2.5 pr-8 text-[13px] uppercase text-ink outline-none placeholder:normal-case focus:border-signal"
                    />
                    {filters.feeder && (
                      <button
                        onClick={() => setFilters({ ...filters, feeder: '' })}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                        aria-label="Limpar alimentador"
                      >
                        <IconClose size={15} />
                      </button>
                    )}
                  </div>
                  <datalist id="iem-feeders">
                    {props.feeders.map((f) => (
                      <option key={f} value={f} />
                    ))}
                  </datalist>
                </label>
              </div>
            </Section>

            <Section title="Rede de distribuição" defaultOpen={false}>
              <p className="mb-2 text-xs text-muted">
                Desenha os trechos de rede da base. Os arquivos são grandes e carregam sob demanda.
              </p>
              <ul className="space-y-1">
                {meta.bases.map((b) => {
                  const on = !!props.linesOn[b.slug];
                  const busy = !!props.linesLoading[b.slug];
                  return (
                    <li key={b.slug}>
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-canvas">
                        <input
                          type="checkbox"
                          className="iem-check"
                          checked={on}
                          disabled={busy}
                          onChange={() => props.toggleLines(b.slug)}
                        />
                        <span className="h-0.5 w-5 rounded" style={{ background: BASE_COLORS[b.slug] ?? '#1f6feb' }} />
                        <span className="flex-1 text-[13px] text-ink">{b.name}</span>
                        <span className="text-xs tabular-nums text-muted">
                          {busy ? 'Carregando…' : `${fmtInt(b.lines)} trechos`}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </Section>

            <p className="border-t border-line-soft px-4 py-4 text-xs text-muted">
              Dados das bases KMZ atualizados em{' '}
              {new Date(meta.generatedAt).toLocaleDateString('pt-BR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
              .
            </p>
          </>
        )}
      </div>
    </aside>
  );
}
