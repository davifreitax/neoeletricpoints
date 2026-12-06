'use client';

import { useState } from 'react';
import type { PointInfo } from '@/lib/types';
import { assetStyle, FAMILY_LABEL } from '@/lib/assets';
import { extraFields, keyFields } from '@/lib/attrs';
import {
  bearing,
  compassName,
  distanceMeters,
  fmtDistance,
  googleMapsPlace,
  googleMapsRoute,
  type LatLon,
} from '@/lib/geo';
import { AssetIcon } from '@/components/ui/AssetIcon';
import {
  IconCheck,
  IconChevronDown,
  IconClose,
  IconCopy,
  IconExternal,
  IconNetwork,
  IconRoute,
} from '@/components/ui/Icons';

export function AssetCard({
  point,
  me,
  onClose,
  onOpenCode,
  onShowFeeder,
  onRequestLocation,
  online,
}: {
  point: PointInfo;
  me: LatLon | null;
  online: boolean;
  onClose: () => void;
  onOpenCode: (code: string) => void;
  onShowFeeder: (feeder: string) => void;
  onRequestLocation: () => void;
}) {
  const st = assetStyle(point.tipo);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const dest: LatLon = [point.lat, point.lon];
  const dist = me ? distanceMeters(me, dest) : null;
  const dir = me ? bearing(me, dest) : null;
  const coordText = `${point.lat.toFixed(6)}, ${point.lon.toFixed(6)}`;
  const fields = keyFields(point);
  const extra = extraFields(point);
  const feeder = point.alimentador || point.attrs['Alimentado'] || '';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(coordText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = coordText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="iem-float iem-rise flex max-h-full w-full flex-col overflow-hidden" role="dialog" aria-label={`Ativo ${point.id}`}>
      {/* Cabeçalho com a cor do tipo */}
      <div className="relative px-4 pb-3 pt-4" style={{ boxShadow: `inset 0 3px 0 ${st.color}` }}>
        <button
          onClick={onClose}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
          aria-label="Fechar"
        >
          <IconClose size={17} />
        </button>
        <div className="flex items-start gap-3 pr-8">
          <AssetIcon tipo={point.tipo} size={40} />
          <div className="min-w-0">
            <p className="text-xs font-medium" style={{ color: st.color }}>
              {st.label}
            </p>
            <h2 className="truncate text-xl font-semibold leading-tight text-ink">{point.id || point.nome}</h2>
            <p className="mt-0.5 text-xs text-muted">{FAMILY_LABEL[st.family]}</p>
          </div>
        </div>
      </div>

      <div className="iem-scroll min-h-0 flex-1 overflow-y-auto px-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-line-soft py-3">
          {fields.map((f) => (
            <div key={f.label} className="min-w-0">
              <dt className="text-[11.5px] text-muted">{f.label}</dt>
              <dd className="truncate text-[13.5px] font-medium text-ink">
                {f.link ? (
                  <button onClick={() => onOpenCode(f.link!)} className="text-signal hover:underline" title="Abrir este ativo">
                    {f.value}
                  </button>
                ) : (
                  f.value
                )}
              </dd>
            </div>
          ))}
        </dl>

        {dist !== null && dir !== null && (
          <div className="mb-2 flex items-center gap-3 rounded-xl border border-signal/25 bg-signal-soft px-3 py-2">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper text-signal shadow-sm"
              aria-hidden
            >
              <svg width="18" height="18" viewBox="0 0 24 24" style={{ transform: `rotate(${dir}deg)` }}>
                <path d="M12 3l6 16-6-3.5L6 19z" fill="currentColor" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-[11.5px] text-muted">A partir da sua posição (GPS)</p>
              <p className="text-[13.5px] font-semibold text-ink">
                {fmtDistance(dist)} a {compassName(dir)}{' '}
                <span className="font-normal text-muted">({Math.round(dir)}°)</span>
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2">
          <div className="min-w-0">
            <p className="text-[11.5px] text-muted">Coordenadas</p>
            <p className="truncate text-[13px] font-medium tabular-nums text-ink">{coordText}</p>
          </div>
          <button
            onClick={copy}
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 text-xs font-medium text-ink-2 hover:border-signal hover:text-brand"
          >
            {copied ? <IconCheck size={15} className="text-ok" /> : <IconCopy size={15} />}
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>

        {extra.length > 0 && (
          <div className="py-2">
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex w-full items-center justify-between py-1.5 text-[13px] font-medium text-ink"
              aria-expanded={expanded}
            >
              {expanded ? 'Menos detalhes' : `Mais detalhes (${extra.length})`}
              <IconChevronDown size={16} className={`text-muted transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </button>
            {expanded && (
              <dl className="divide-y divide-line-soft">
                {extra.map((f) => (
                  <div key={f.label} className="flex justify-between gap-4 py-1.5 text-[13px]">
                    <dt className="shrink-0 text-muted">{f.label}</dt>
                    <dd className="text-right font-medium text-ink [overflow-wrap:anywhere]">{f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2 border-t border-line-soft bg-paper p-3">
        <a
          href={googleMapsRoute(dest, me)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            if (!me) onRequestLocation();
          }}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[14px] font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
        >
          <IconRoute size={18} />
          Gerar rota
          {dist !== null && <span className="ml-1 rounded-md bg-white/15 px-1.5 py-0.5 text-xs font-medium">{fmtDistance(dist)}</span>}
        </a>
        <p className="text-center text-[11.5px] text-muted">
          {!online
            ? 'Sem internet: o Google Maps só traça a rota se a área estiver baixada nele. Use a direção acima.'
            : me
              ? 'Rota a partir da sua localização atual, no Google Maps.'
              : 'O Google Maps usa o GPS do aparelho como ponto de partida.'}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <a
            href={googleMapsPlace(point.lat, point.lon)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line text-[13px] font-medium text-ink-2 hover:border-signal hover:text-brand"
          >
            <IconExternal size={15} />
            Ver no Google Maps
          </a>
          <button
            onClick={() => feeder && onShowFeeder(feeder)}
            disabled={!feeder}
            className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line text-[13px] font-medium text-ink-2 hover:border-signal hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
            title={feeder ? `Mostrar só o alimentador ${feeder}` : 'Ativo sem alimentador informado'}
          >
            <IconNetwork size={15} />
            {feeder ? `Só o ${feeder}` : 'Sem alimentador'}
          </button>
        </div>
      </div>
    </div>
  );
}
