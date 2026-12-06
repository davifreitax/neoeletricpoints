import type { CompactPoint, LineInfo, Meta, PointInfo, PointsFile } from './types';
import { normalize } from './text';

// Caminhos relativos à raiz do site (o IEM deve ser publicado na raiz do
// domínio ou subdomínio).
const DATA = '/data';

export async function fetchMeta(): Promise<Meta> {
  const res = await fetch(`${DATA}/meta.json`, { cache: 'force-cache' });
  if (!res.ok) throw new Error(`Não foi possível carregar os metadados (HTTP ${res.status}).`);
  return (await res.json()) as Meta;
}

export function decodePoint(cp: CompactPoint, idx: number): PointInfo {
  const p = cp.p;
  const id = p[0] ?? '';
  const nome = p[1] ?? '';
  const cidade = p[3] ?? '';
  const base = p[5] ?? '';
  const alimentador = p[6] ?? '';
  return {
    id,
    nome,
    tipo: p[2] ?? 'ponto',
    cidade,
    regiao: p[4] ?? '',
    base,
    alimentador,
    modelo: p[7] ?? '',
    estado_op: p[8] ?? '',
    tensao: p[9] ?? '',
    potencia: p[10] ?? '',
    attrs: cp.a ?? {},
    lat: cp.c[1],
    lon: cp.c[0],
    idx,
    key: normalize(`${id} ${nome} ${alimentador} ${cidade} ${base}`),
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
  const res = await fetch(`${DATA}/points.all.json`, { cache: 'force-cache' });
  if (!res.ok) throw new Error(`Não foi possível carregar os ativos (HTTP ${res.status}).`);
  const data = (await res.json()) as PointsFile;
  return data.features.map(decodePoint);
}

export async function fetchLines(slug: string): Promise<LineInfo[]> {
  const res = await fetch(`${DATA}/lines.${slug}.json`, { cache: 'force-cache' });
  if (!res.ok) throw new Error(`Não foi possível carregar a rede (HTTP ${res.status}).`);
  const data = (await res.json()) as { features: { c: [number, number][]; p: string[] }[] };
  return data.features.map(decodeLine);
}
