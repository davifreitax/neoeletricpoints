// Identidade visual dos ativos elétricos do IEM.
// Cada tipo tem: cor própria, uma forma externa que indica a família do
// equipamento e um símbolo técnico (inspirado em diagramas unifilares).

export type AssetFamily = 'transformacao' | 'manobra' | 'protecao' | 'rede';

export interface AssetStyle {
  key: string;
  label: string;
  short: string;
  color: string;
  family: AssetFamily;
  /** Traços SVG do símbolo, em viewBox 24×24, desenhados em branco. */
  glyph: string;
  /** Descrição curta usada na legenda e pelo assistente. */
  hint: string;
}

export const FAMILY_LABEL: Record<AssetFamily, string> = {
  transformacao: 'Transformação',
  manobra: 'Chaves e manobra',
  protecao: 'Proteção e regulação',
  rede: 'Rede e estruturas',
};

export const FAMILY_ORDER: AssetFamily[] = ['transformacao', 'manobra', 'protecao', 'rede'];

const term = (x: number, y: number, filled = true) =>
  `<circle cx="${x}" cy="${y}" r="1.6" ${filled ? 'fill="#fff" stroke="none"' : 'fill="none"'}/>`;

export const ASSET_STYLES: Record<string, AssetStyle> = {
  cd: {
    key: 'cd',
    label: 'Centro de Distribuição',
    short: 'CD',
    color: '#1D4ED8',
    family: 'transformacao',
    glyph: '<circle cx="9.2" cy="12" r="5.2"/><circle cx="14.8" cy="12" r="5.2"/>',
    hint: 'Transformador de distribuição (posto de transformação).',
  },
  chave_fusivel: {
    key: 'chave_fusivel',
    label: 'Chave Fusível',
    short: 'CF',
    color: '#EA580C',
    family: 'manobra',
    glyph: '<path d="M2.5 12H21.5"/><rect x="7" y="8.5" width="10" height="7" rx="1.2"/>',
    hint: 'Proteção por elo fusível com abertura manual.',
  },
  chave_fusivel_lamina: {
    key: 'chave_fusivel_lamina',
    label: 'Chave Fusível Lâmina',
    short: 'CFL',
    color: '#C2410C',
    family: 'manobra',
    glyph: '<path d="M3 17H6.5M17.5 17H21"/><path d="M6.5 17L17 6.5"/><rect x="9.3" y="9.6" width="5" height="3.6" rx=".6" transform="rotate(-45 11.8 11.4)" fill="#fff"/>' + term(6.5, 17),
    hint: 'Chave fusível com lâmina seccionadora.',
  },
  chave_fusivel_religadora: {
    key: 'chave_fusivel_religadora',
    label: 'Chave Fusível Religadora',
    short: 'CFR',
    color: '#B45309',
    family: 'manobra',
    glyph: '<path d="M2.5 15H21.5"/><rect x="7.5" y="12" width="9" height="6" rx="1"/><path d="M8.5 8.2a4.6 4.6 0 0 1 7.6-1.4"/><path d="M16.6 4.4v2.8h-2.8"/>',
    hint: 'Chave fusível que religa automaticamente após a queima do elo.',
  },
  chave_faca: {
    key: 'chave_faca',
    label: 'Chave Faca',
    short: 'CFA',
    color: '#DC2626',
    family: 'manobra',
    glyph: '<path d="M3 17H7.5M16.5 17H21"/><path d="M7.5 17L17 7.5"/><path d="M15.2 5.7l3.6 3.6"/>' + term(7.5, 17),
    hint: 'Seccionadora tipo faca, operada sem carga.',
  },
  chave_na: {
    key: 'chave_na',
    label: 'Chave NA',
    short: 'NA',
    color: '#9F1239',
    family: 'manobra',
    glyph: '<path d="M2.5 14H7M17 14H21.5"/>' + term(8.6, 14, false) + term(15.4, 14, false) + '<path d="M9.8 12.8L15 8.2" stroke-dasharray="2 1.6"/>',
    hint: 'Chave normalmente aberta, ponto de manobra entre circuitos.',
  },
  chave_op_carga: {
    key: 'chave_op_carga',
    label: 'Chave de Operação em Carga',
    short: 'COC',
    color: '#0E7490',
    family: 'manobra',
    glyph: '<path d="M3 17H7.5M16.5 17H21"/><path d="M7.5 17L15.5 9"/><path d="M14.5 4.5a4 4 0 0 1 5 5"/><path d="M13.8 7.2a1.6 1.6 0 0 1 3 1.8"/>' + term(7.5, 17),
    hint: 'Seccionadora capaz de abrir o circuito com carga.',
  },
  ctl: {
    key: 'ctl',
    label: 'Chave Telecomandada (CTL)',
    short: 'CTL',
    color: '#7C3AED',
    family: 'manobra',
    glyph: '<path d="M3 19H7M15 19H21"/><path d="M7 19L13.5 12.5"/><path d="M16 9.5a2.2 2.2 0 0 1 2.2 2.2"/><path d="M16 6a5.7 5.7 0 0 1 5.7 5.7"/>' + term(7, 19) + '<circle cx="16" cy="11.7" r="1.2" fill="#fff" stroke="none"/>',
    hint: 'Chave operada remotamente pelo centro de operação.',
  },
  religador: {
    key: 'religador',
    label: 'Religador',
    short: 'REL',
    color: '#15803D',
    family: 'protecao',
    glyph: '<path d="M18.4 13.5A6.6 6.6 0 1 1 16.9 7"/><path d="M17.6 3.4v4.2h-4.2"/><circle cx="12" cy="12.6" r="1.6" fill="#fff" stroke="none"/>',
    hint: 'Disjuntor automático que tenta religar a rede após uma falta.',
  },
  regulador: {
    key: 'regulador',
    label: 'Regulador de Tensão',
    short: 'REG',
    color: '#0F766E',
    family: 'protecao',
    glyph: '<circle cx="12" cy="12" r="6.4"/><path d="M5.5 18.5L18 6"/><path d="M13.4 6H18v4.6"/>',
    hint: 'Ajusta a tensão da rede ao longo do alimentador.',
  },
  seccionalizador: {
    key: 'seccionalizador',
    label: 'Seccionalizador',
    short: 'SEC',
    color: '#4D7C0F',
    family: 'protecao',
    glyph: '<path d="M2.5 12H6.5M17.5 12H21.5"/><rect x="6.5" y="7.5" width="11" height="9" rx="1.4"/><path d="M9.8 10v4M12 10v4M14.2 10v4"/>',
    hint: 'Conta as operações do religador e isola o trecho com defeito.',
  },
  fusesaver: {
    key: 'fusesaver',
    label: 'Fusesaver',
    short: 'FS',
    color: '#BE185D',
    family: 'protecao',
    glyph: '<path d="M12 3.2l7 2.8v5.2c0 4.6-3 7.8-7 9.6-4-1.8-7-5-7-9.6V6z"/><path d="M13 7.5l-3 4.8h4l-3 4.6" stroke-width="1.7"/>',
    hint: 'Disjuntor de ramal que evita a queima do fusível em faltas transitórias.',
  },
  tripsaver: {
    key: 'tripsaver',
    label: 'TripSaver',
    short: 'TS',
    color: '#A21CAF',
    family: 'protecao',
    glyph: '<rect x="8" y="12.5" width="8" height="6" rx="1"/><path d="M12 12.5V9.5"/><path d="M6.6 9.2A6 6 0 0 1 17 6.2"/><path d="M17.8 3.2v3.6h-3.6"/>',
    hint: 'Religador de ramal montado no lugar de uma chave fusível.',
  },
  saida_alimentador: {
    key: 'saida_alimentador',
    label: 'Saída do Alimentador',
    short: 'SA',
    color: '#0B3D91',
    family: 'rede',
    glyph: '<path d="M6 4.5v15" stroke-width="3"/><path d="M6 12H18.5"/><path d="M14.8 8.3l3.7 3.7-3.7 3.7"/>',
    hint: 'Início do alimentador, na saída da subestação.',
  },
  torre_at: {
    key: 'torre_at',
    label: 'Torre de Linha de Transmissão',
    short: 'LT',
    color: '#475569',
    family: 'rede',
    glyph: '<path d="M8.2 21L12 3l3.8 18"/><path d="M5.5 7.5h13"/><path d="M9.6 13.5h4.8M9.4 13.5l5.2 5.5M14.6 13.5l-5.2 5.5"/>',
    hint: 'Estrutura de linha de alta tensão.',
  },
  ponto: {
    key: 'ponto',
    label: 'Ponto Elétrico',
    short: 'PT',
    color: '#64748B',
    family: 'rede',
    glyph: '<path d="M12 4v16.5"/><path d="M6.5 7h11"/><path d="M8 7v2.2M16 7v2.2"/>',
    hint: 'Poste ou ponto genérico da rede de distribuição.',
  },
};

export function assetStyle(key: string): AssetStyle {
  return ASSET_STYLES[key] || ASSET_STYLES.ponto;
}

// ---------------------------------------------------------------------------
// Formas externas por família (viewBox 40×40, com folga para a borda).
// ---------------------------------------------------------------------------
const FAMILY_PATH: Record<AssetFamily, string> = {
  // hexágono
  transformacao:
    'M20 2.6 L35.1 11.3 L35.1 28.7 L20 37.4 L4.9 28.7 L4.9 11.3 Z',
  // círculo
  manobra: 'M20 3 A17 17 0 1 1 19.99 3 Z',
  // quadrado arredondado
  protecao:
    'M10.5 3.5 H29.5 A7 7 0 0 1 36.5 10.5 V29.5 A7 7 0 0 1 29.5 36.5 H10.5 A7 7 0 0 1 3.5 29.5 V10.5 A7 7 0 0 1 10.5 3.5 Z',
  // losango arredondado
  rede:
    'M17.2 3.6 Q20 0.8 22.8 3.6 L36.4 17.2 Q39.2 20 36.4 22.8 L22.8 36.4 Q20 39.2 17.2 36.4 L3.6 22.8 Q0.8 20 3.6 17.2 Z',
};

const GLYPH_SCALE: Record<AssetFamily, number> = {
  transformacao: 0.95,
  manobra: 1,
  protecao: 1.05,
  rede: 0.82,
};

/** SVG completo do marcador de um tipo de ativo. */
export function assetMarkerSvg(key: string, opts: { selected?: boolean } = {}): string {
  const s = assetStyle(key);
  const shape = FAMILY_PATH[s.family];
  const k = GLYPH_SCALE[s.family];
  const g = 24 * k;
  const off = (40 - g) / 2;
  const halo = opts.selected
    ? `<path d="${shape}" fill="none" stroke="${s.color}" stroke-opacity=".28" stroke-width="9"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 48 48" width="48" height="48">${halo}<path d="${shape}" fill="rgba(15,30,54,.28)" transform="translate(0 1.6)"/><path d="${shape}" fill="${s.color}" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><g transform="translate(${off} ${off}) scale(${k})" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${s.glyph}</g></svg>`;
}

/** Ícone compacto (sem sombra) para legenda, listas e cartões. */
export function assetBadgeSvg(key: string): string {
  const s = assetStyle(key);
  const shape = FAMILY_PATH[s.family];
  const k = GLYPH_SCALE[s.family];
  const g = 24 * k;
  const off = (40 - g) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="${shape}" fill="${s.color}"/><g transform="translate(${off} ${off}) scale(${k})" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${s.glyph}</g></svg>`;
}

export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
