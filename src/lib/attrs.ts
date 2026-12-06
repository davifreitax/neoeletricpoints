import type { PointInfo } from './types';
import { assetStyle } from './assets';
import { titleCase } from './text';

const BASE_NAMES: Record<string, string> = {
  CAMPOS: 'Campos',
  CANTAGALO: 'Cantagalo',
  ITAPERUNA: 'Itaperuna',
  MACAE: 'Macaé',
  PADUA: 'Pádua',
};

export function baseName(uot: string): string {
  return BASE_NAMES[uot] ?? titleCase(uot);
}

/** Nomes amigáveis para os campos que vêm dos KMZ. */
const LABELS: Record<string, string> = {
  'Dispisitivo de Proteção': 'Dispositivo de proteção',
  'Pot. Instalada (KVA)': 'Potência instalada',
  'Quantidade de clientes': 'Clientes atendidos',
  Clientes: 'Clientes atendidos',
  'Cliente Vital': 'Cliente vital',
  AREA: 'Área',
  Area: 'Área',
  Alimentado: 'Alimentador',
  NIvel_de_v: 'Nível de tensão',
  Nome_LINHA: 'Linha de transmissão',
  Esforco: 'Esforço',
  COD_ID: 'Código da estrutura',
  UTM_X: 'UTM X',
  UTM_Y: 'UTM Y',
  Tipo: 'Tipo (código)',
  Equipamento: 'Equipamento',
  Descrição: 'Descrição',
};

const HIDDEN = new Set(['bbb', 'Time']);

function formatValue(key: string, value: string): string {
  if (key === 'AREA' || key === 'Area') return value === 'U' ? 'Urbana' : value === 'R' ? 'Rural' : value;
  if (key === 'Cliente Vital') return value === '1' ? 'Sim' : value === '0' ? 'Não' : value;
  if (key === 'Pot. Instalada (KVA)') return `${value} kVA`;
  return value;
}

export interface Field {
  label: string;
  value: string;
  /** código de outro ativo que pode ser aberto ao clicar */
  link?: string;
}

/** Destaques do ativo (mostrados sempre no cartão). */
export function keyFields(p: PointInfo): Field[] {
  const a = p.attrs;
  const out: Field[] = [];
  const feeder = p.alimentador || a['Alimentado'] || '';
  if (feeder) out.push({ label: 'Alimentador', value: feeder });
  out.push({ label: 'Cidade', value: p.cidade || '—' });
  out.push({ label: 'Base', value: baseName(p.base) });
  const clientes = a['Quantidade de clientes'] || a['Clientes'];
  if (clientes) out.push({ label: 'Clientes atendidos', value: clientes });
  const kva = a['Pot. Instalada (KVA)'];
  if (kva) out.push({ label: 'Potência instalada', value: `${kva} kVA` });
  else if (p.potencia) out.push({ label: 'Potência', value: p.potencia });
  if (p.tensao) out.push({ label: 'Tensão', value: p.tensao });
  if (p.estado_op) out.push({ label: 'Estado', value: p.estado_op });
  const prot = a['Dispisitivo de Proteção'];
  if (prot && prot !== p.id) out.push({ label: 'Protegido por', value: prot, link: prot });
  return out;
}

/** Todos os demais campos, para a seção "Mais detalhes". */
export function extraFields(p: PointInfo): Field[] {
  const shown = new Set(['Alimentado', 'Quantidade de clientes', 'Clientes', 'Pot. Instalada (KVA)', 'Dispisitivo de Proteção']);
  const out: Field[] = [];
  if (p.nome && p.nome !== p.id) out.push({ label: 'Nome', value: p.nome });
  if (p.regiao) out.push({ label: 'Região', value: p.regiao });
  if (p.modelo) out.push({ label: 'Modelo', value: p.modelo });
  for (const [k, v] of Object.entries(p.attrs)) {
    if (!v || shown.has(k) || HIDDEN.has(k)) continue;
    if (k === 'Ponto Elétrico' && v === p.id) continue;
    if ((k === 'Descrição' || k === 'Equipamento') && v === assetStyle(p.tipo).label) continue;
    out.push({ label: LABELS[k] ?? k, value: formatValue(k, v) });
  }
  return out;
}
