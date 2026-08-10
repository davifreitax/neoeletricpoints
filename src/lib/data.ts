import type { CompactPoint, LineInfo, Meta, PointInfo, PointsFile } from './types';

export async function fetchMeta(): Promise<Meta> {
  const res = await fetch('/data/meta.json', { cache: 'force-cache' });
  if (!res.ok) throw new Error(`Falha ao carregar metadados (${res.status})`);
  return (await res.json()) as Meta;
}

export function decodePoint(cp: CompactPoint): PointInfo {
  const p = cp.p;
  return {
    id: p[0] ?? '',
    nome: p[1] ?? '',
    tipo: p[2] ?? 'ponto',
    cidade: p[3] ?? '',
    regiao: p[4] ?? '',
    base: p[5] ?? '',
    alimentador: p[6] ?? '',
    modelo: p[7] ?? '',
    estado_op: p[8] ?? '',
    tensao: p[9] ?? '',
    potencia: p[10] ?? '',
    attrs: cp.a ?? {},
    lat: cp.c[1],
    lon: cp.c[0],
  };
}

export function decodeLine(f: { c: [number, number][]; p: string[] }): LineInfo {
  return {
    alimentador: f.p[0] ?? '',
    tensao: f.p[1] ?? '',
    condutor: f.p[2] ?? '',
    comprimento: f.p[3] ?? '',
    tipoRede: f.p[4] ?? '',
    coords: f.c,
  };
}

export async function fetchPoints(): Promise<PointInfo[]> {
  const res = await fetch('/data/points.all.json', { cache: 'force-cache' });
  if (!res.ok) throw new Error(`Falha ao carregar pontos (${res.status})`);
  const data = (await res.json()) as PointsFile;
  return data.features.map(decodePoint);
}

export async function fetchLines(slug: string): Promise<LineInfo[]> {
  const res = await fetch(`/data/lines.${slug}.json`, { cache: 'force-cache' });
  if (!res.ok) throw new Error(`Falha ao carregar linhas (${res.status})`);
  const data = (await res.json()) as { features: { c: [number, number][]; p: string[] }[] };
  return data.features.map(decodeLine);
}
