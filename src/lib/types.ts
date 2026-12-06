export interface TypeMeta {
  key: string;
  label: string;
  short: string;
  color: string;
  order: number;
}

export interface BaseMeta {
  slug: string;
  name: string;
  uot: string;
  file: string;
  points: number;
  lines: number;
}

export interface Meta {
  app: string;
  generatedAt: string;
  estado: string;
  totalPoints: number;
  totalLines: number;
  bases: BaseMeta[];
  types: Record<string, TypeMeta>;
  countsByType: Record<string, number>;
  countsByCity: Record<string, number>;
  countsByRegion: Record<string, number>;
}

export const POINT_SCHEMA = [
  'id',
  'nome',
  'tipo',
  'cidade',
  'regiao',
  'base',
  'alimentador',
  'modelo',
  'estado_op',
  'tensao',
  'potencia',
] as const;

export type PointProps = (typeof POINT_SCHEMA)[number];

export interface CompactPoint {
  c: [number, number];
  p: string[];
  a?: Record<string, string>;
}

export interface PointInfo {
  id: string;
  nome: string;
  tipo: string;
  cidade: string;
  regiao: string;
  base: string;
  alimentador: string;
  modelo: string;
  estado_op: string;
  tensao: string;
  potencia: string;
  attrs: Record<string, string>;
  lat: number;
  lon: number;
  /** Posição no array global (identificador único no cliente). */
  idx: number;
  /** Texto normalizado (sem acentos, minúsculo) usado na busca. */
  key: string;
}

export interface CompactLine {
  c: [number, number][];
  p: [string, string, string, string, string];
}

export interface LineInfo {
  alimentador: string;
  tensao: string;
  condutor: string;
  comprimento: string;
  tipoRede: string;
  coords: [number, number][];
}

export interface PointsFile {
  v: number;
  schema?: string[];
  features: CompactPoint[];
}
