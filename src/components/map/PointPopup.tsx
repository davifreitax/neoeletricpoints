'use client';

import type { PointInfo, TypeMeta } from '@/lib/types';

function fmtCoord(v: number): string {
  return v.toFixed(5).replace('.', ',');
}

function Row({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-3 border-b border-zinc-100 py-0.5 text-xs">
      <span className="shrink-0 text-zinc-500">{label}</span>
      <span className="text-right font-medium text-zinc-800">{value}</span>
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
    <div className="w-60 min-w-52 text-left">
      <div className="mb-1 flex items-center gap-2">
        <span
          className="inline-block h-3 w-3 shrink-0 rounded-full"
          style={{ background: type.color }}
        />
        <span className="truncate text-sm font-bold text-zinc-900">{type.label}</span>
      </div>
      {point.nome && point.nome !== point.id && (
        <div className="mb-1 truncate text-xs text-zinc-600">{point.nome}</div>
      )}
      {rows.map(([k, v]) =>
        v ? <Row key={k} label={k} value={v} /> : null
      )}
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <a
          href={gmaps}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded bg-blue-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
        >
          Google Maps
        </a>
        <a
          href={routeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
        >
          Gerar rota
        </a>
        <button
          onClick={copy}
          className="rounded border border-zinc-300 px-2 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100"
        >
          Copiar coordenadas
        </button>
      </div>
      <div className="mt-1 text-[11px] text-zinc-500">
        {coordsLabel}
      </div>
    </div>
  );
}
