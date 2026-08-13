'use client';

import type { PointInfo, TypeMeta } from '@/lib/types';
import { shapeForType } from '@/lib/shapes';

function fmtCoord(v: number): string {
  return v.toFixed(5).replace('.', ',');
}

function Row({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-3 border-b border-border/60 py-1 text-xs">
      <span className="shrink-0 text-muted-2">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  );
}

export function PointPopup({
  point,
  types,
  origin,
}: {
  point: PointInfo;
  types: Record<string, TypeMeta>;
  origin?: [number, number] | null;
}) {
  const type = types[point.tipo] || types.ponto;
  const gmaps = `https://www.google.com/maps/search/?api=1&query=${point.lat},${point.lon}`;
  const latStr = fmtCoord(point.lat);
  const lonStr = fmtCoord(point.lon);
  const coordsLabel = `${latStr}, ${lonStr}`;
  const routeUrl = origin
    ? `https://www.google.com/maps/dir/?api=1&origin=${origin[0]},${origin[1]}&destination=${point.lat},${point.lon}&travelmode=driving`
    : gmaps;

  const copy = () => {
    try {
      navigator.clipboard?.writeText(coordsLabel);
    } catch {
      // ignore
    }
  };

  const rows: [string, string][] = [
    ['Código', point.id],
    ['Nome', point.nome],
    ['Cidade', point.cidade],
    ['Região', point.regiao],
    ['Base', point.base],
    ['Alimentador', point.alimentador],
    ['Modelo', point.modelo],
    ['Estado', point.estado_op],
    ['Tensão', point.tensao],
    ['Potência', point.potencia],
    ...Object.entries(point.attrs),
  ];

  return (
    <div className="w-64 min-w-56 text-left">
      <div className="mb-2 flex items-center gap-2">
        <span
          className={`nep-swatch shrink-0 ${
            shapeForType(type.key) === 'circle' ? '' : `nep-swatch--${shapeForType(type.key)}`
          }`}
          style={{ background: type.color, width: '0.75rem', height: '0.75rem' }}
        />
        <span className="truncate text-sm font-bold text-foreground">{type.label}</span>
      </div>
      {point.nome && point.nome !== point.id && (
        <div className="mb-2 truncate text-xs text-muted-2">{point.nome}</div>
      )}
      {rows.map(([k, v]) =>
        v ? <Row key={k} label={k} value={v} /> : null
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        <a
          href={gmaps}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus:ring-1 focus:ring-accent"
        >
          Google Maps
        </a>
        <a
          href={routeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-400"
        >
          Gerar rota
        </a>
        <button
          onClick={copy}
          className="rounded-lg border border-border bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:bg-surface focus:outline-none focus:ring-1 focus:ring-accent"
        >
          Copiar coordenadas
        </button>
      </div>
      <div className="mt-1.5 text-[11px] text-muted-2">{coordsLabel}</div>
    </div>
  );
}
