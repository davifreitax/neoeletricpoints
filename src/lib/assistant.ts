// Motor do Assistente IEM.
// Entende perguntas em português sobre os ativos carregados no mapa e responde
// com texto, lista de ativos e ações (abrir no mapa, gerar rota, filtrar).
// Funciona 100% no navegador. Quando o servidor tem uma chave de IA configurada
// (api/chat.php), a resposta é reescrita em linguagem natural pela IA, usando
// apenas os fatos calculados aqui.

import type { Meta, PointInfo } from './types';
import { ASSET_STYLES, assetStyle } from './assets';
import { normalize, fmtInt } from './text';
import { distanceMeters, fmtDistance, parseCoordinates, type LatLon } from './geo';
import { searchPoints } from './search';
import { baseName } from './attrs';

export type AssistantAction =
  | { kind: 'select'; point: PointInfo; label?: string }
  | { kind: 'route'; point: PointInfo }
  | { kind: 'locate' }
  | { kind: 'filter'; filter: { tipo?: string; cidade?: string; base?: string; feeder?: string }; label: string }
  | { kind: 'coords'; pos: LatLon };

export interface AssistantReply {
  text: string;
  points?: PointInfo[];
  /** distância até cada ponto da lista, quando relevante */
  distances?: number[];
  actions?: AssistantAction[];
  /** ação executada automaticamente assim que a resposta chega */
  auto?: AssistantAction;
  /** resumo factual enviado à IA (quando habilitada) */
  facts: string;
}

export interface AssistantContext {
  points: PointInfo[];
  meta: Meta;
  me: LatLon | null;
  selected: PointInfo | null;
}

// ---------------------------------------------------------------------------
// Vocabulário
// ---------------------------------------------------------------------------
// A ordem importa: termos mais específicos primeiro.
const TYPE_TERMS: [string, string[]][] = [
  ['chave_fusivel_religadora', ['fusivel religadora', 'fusiveis religadoras', 'chave religadora', 'chaves religadoras', 'religadora', 'religadoras']],
  ['chave_fusivel_lamina', ['fusivel lamina', 'fusiveis lamina', 'chave lamina', 'chaves lamina', 'lamina', 'laminas']],
  ['chave_op_carga', ['operacao em carga', 'op carga', 'coc']],
  ['chave_na', ['chave na', 'chaves na', 'normalmente aberta', 'normalmente abertas', 'normal aberta', 'chave aberta']],
  ['chave_faca', ['chave faca', 'chaves faca', 'faca', 'facas']],
  ['chave_fusivel', ['chave fusivel', 'chaves fusiveis', 'chaves fusivel', 'fusivel', 'fusiveis']],
  ['ctl', ['telecomandada', 'telecomandadas', 'telecomando', 'ctl', 'ctls']],
  ['religador', ['religador', 'religadores']],
  ['regulador', ['regulador', 'reguladores', 'regulador de tensao']],
  ['seccionalizador', ['seccionalizador', 'seccionalizadores', 'seccionador', 'seccionadores']],
  ['fusesaver', ['fusesaver', 'fusesavers', 'fuse saver']],
  ['tripsaver', ['tripsaver', 'tripsavers', 'trip saver']],
  ['saida_alimentador', ['saida do alimentador', 'saida de alimentador', 'saidas de alimentador', 'saidas dos alimentadores', 'saida']],
  ['torre_at', ['torre', 'torres', 'linha de transmissao', 'linhas de transmissao']],
  ['cd', ['centro de distribuicao', 'centros de distribuicao', 'transformador', 'transformadores', 'trafo', 'trafos', 'cd', 'cds', 'posto de transformacao']],
  ['ponto', ['ponto eletrico', 'pontos eletricos', 'poste', 'postes']],
];

const CITY_ALIASES: Record<string, string> = {
  padua: 'Santo Antônio de Pádua',
  'santo antonio': 'Santo Antônio de Pádua',
  campos: 'Campos dos Goytacazes',
  'sao francisco': 'São Francisco de Itabapoana',
  sfi: 'São Francisco de Itabapoana',
  sjb: 'São João da Barra',
  'bom jesus': 'Bom Jesus do Itabapoana',
  trajano: 'Trajano de Morais',
};

function hasWord(text: string, term: string): boolean {
  return new RegExp(`(^|[^a-z0-9])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(text);
}

function detectType(text: string): string | null {
  for (const [key, terms] of TYPE_TERMS) {
    for (const t of terms) if (hasWord(text, t)) return key;
  }
  return null;
}

function detectCity(text: string, meta: Meta): string | null {
  const cities = Object.keys(meta.countsByCity).sort((a, b) => b.length - a.length);
  for (const c of cities) if (hasWord(text, normalize(c))) return c;
  for (const [alias, city] of Object.entries(CITY_ALIASES)) {
    if (hasWord(text, alias) && meta.countsByCity[city] !== undefined) return city;
  }
  return null;
}

function detectBase(text: string, meta: Meta): string | null {
  const m = text.match(/\bbase (?:de |do |da )?([a-z ]+)/);
  if (!m) return null;
  const want = m[1].trim();
  for (const b of meta.bases) {
    if (want.startsWith(normalize(b.uot)) || want.startsWith(normalize(b.name))) return b.uot;
  }
  return null;
}

function detectFeeder(text: string, feeders: Set<string>): string | null {
  const m = text.match(/alimentador(?:es)?\s+([a-z0-9][a-z0-9\-_/.]*)/);
  if (m) {
    const want = m[1].toUpperCase();
    if (feeders.has(want)) return want;
  }
  // código de alimentador solto na frase (ex.: "VAS02")
  for (const tok of text.toUpperCase().split(/[^A-Z0-9]+/)) {
    if (tok.length >= 4 && /[A-Z]/.test(tok) && /\d/.test(tok) && feeders.has(tok)) return tok;
  }
  return null;
}

let feederCache: { src: PointInfo[]; set: Set<string> } | null = null;
function feederSet(points: PointInfo[]): Set<string> {
  if (feederCache?.src === points) return feederCache.set;
  const set = new Set<string>();
  for (const p of points) if (p.alimentador) set.add(p.alimentador.toUpperCase());
  feederCache = { src: points, set };
  return set;
}

/** Tokens que parecem código de ativo (ex.: MC22914, CG2165, 3645654). */
function codeCandidates(raw: string): string[] {
  return raw
    .split(/[\s,;:!?()"']+/)
    .map((t) => t.replace(/[.]+$/, ''))
    .filter((t) => t.length >= 4 && /\d/.test(t) && !/^-?\d+[.,]\d+$/.test(t));
}

// ---------------------------------------------------------------------------
// Respostas
// ---------------------------------------------------------------------------
const HELP_TEXT =
  'Posso localizar qualquer ativo da rede e levar você até ele. Experimente perguntar:\n' +
  '- **MC22914** (código de um ativo)\n' +
  '- **Religador mais próximo de mim**\n' +
  '- **Quantas chaves fusíveis existem em Itaperuna?**\n' +
  '- **Resumo do alimentador VAS02**\n' +
  '- **O que é um seccionalizador?**\n' +
  '- **-21.53, -42.18** (coordenada)';

export const SUGGESTIONS = [
  'Religador mais próximo de mim',
  'Quantos transformadores há em Pádua?',
  'Resumo do alimentador VAS02',
  'O que é uma chave NA?',
];

function plural(n: number, one: string, many: string) {
  return `${fmtInt(n)} ${n === 1 ? one : many}`;
}

function typeLabelPlural(key: string): string {
  const map: Record<string, string> = {
    cd: 'centros de distribuição',
    chave_fusivel: 'chaves fusíveis',
    chave_fusivel_lamina: 'chaves fusíveis lâmina',
    chave_fusivel_religadora: 'chaves fusíveis religadoras',
    chave_faca: 'chaves faca',
    chave_na: 'chaves NA',
    chave_op_carga: 'chaves de operação em carga',
    ctl: 'chaves telecomandadas (CTL)',
    religador: 'religadores',
    regulador: 'reguladores de tensão',
    seccionalizador: 'seccionalizadores',
    fusesaver: 'fusesavers',
    tripsaver: 'tripsavers',
    saida_alimentador: 'saídas de alimentador',
    torre_at: 'torres de linha de transmissão',
    ponto: 'pontos elétricos',
  };
  return map[key] ?? assetStyle(key).label.toLowerCase();
}

function describePoint(p: PointInfo): string {
  const st = assetStyle(p.tipo);
  const parts = [`${st.label} ${p.id}`, p.cidade && `em ${p.cidade}`, p.alimentador && `alimentador ${p.alimentador}`];
  return parts.filter(Boolean).join(', ');
}

function nearest(points: PointInfo[], from: LatLon, n: number) {
  const best: { p: PointInfo; d: number }[] = [];
  for (const p of points) {
    const d = distanceMeters(from, [p.lat, p.lon]);
    if (best.length < n || d < best[best.length - 1].d) {
      best.push({ p, d });
      best.sort((a, b) => a.d - b.d);
      if (best.length > n) best.pop();
    }
  }
  return best;
}

function countBy<T extends string>(items: PointInfo[], f: (p: PointInfo) => T) {
  const m = new Map<T, number>();
  for (const p of items) m.set(f(p), (m.get(f(p)) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export function answer(question: string, ctx: AssistantContext): AssistantReply {
  const raw = question.trim();
  const text = ` ${normalize(raw)} `;
  const { points, meta, me } = ctx;

  if (!raw || /^ *(oi|ola|bom dia|boa tarde|boa noite|ajuda|help|menu|o que voce faz)\b/.test(text.trim())) {
    return { text: `Olá! Sou o assistente do Indica Electric Map. ${HELP_TEXT}`, facts: 'Saudação/ajuda.' };
  }

  // 1. Coordenadas
  const coords = parseCoordinates(raw.replace(/^(ir para|levar para|coordenada[s]?)\s*/i, ''));
  if (coords) {
    const near = nearest(points, coords, 5);
    return {
      text: `Levei o mapa até **${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}**. Estes são os ativos mais próximos desse ponto:`,
      points: near.map((x) => x.p),
      distances: near.map((x) => x.d),
      auto: { kind: 'coords', pos: coords },
      facts: `Coordenada ${coords.join(', ')}. Ativos mais próximos: ${near
        .map((x) => `${describePoint(x.p)} a ${fmtDistance(x.d)}`)
        .join('; ')}.`,
    };
  }

  const tipo = detectType(text);
  const base = detectBase(text, meta);
  let city = detectCity(text, meta);
  // "base Itaperuna" não deve virar também filtro pela cidade de Itaperuna
  if (base && city && normalize(city).includes(normalize(baseName(base)))) city = null;
  const feeders = feederSet(points);
  const feeder = detectFeeder(text, feeders);

  // 2. Explicação de um tipo de equipamento
  if (tipo && /(o que e|o que sao|que e um|que e uma|para que serve|explique|significa|defin)/.test(text)) {
    const st = ASSET_STYLES[tipo];
    const n = meta.countsByType[tipo] ?? 0;
    return {
      text: `**${st.label}**: ${st.hint}\n\nHá ${plural(n, 'unidade cadastrada', 'unidades cadastradas')} no mapa.`,
      actions: [{ kind: 'filter', filter: { tipo }, label: `Ver ${typeLabelPlural(tipo)} no mapa` }],
      facts: `${st.label}: ${st.hint} Total no mapa: ${n}.`,
    };
  }

  // 3. Mais próximo de mim / do ativo selecionado
  if (/(mais proxim|perto de mim|proximo de mim|proxima de mim|perto daqui|mais perto)/.test(text)) {
    const useSelected = /(selecionad|deste ativo|desse ativo|deste ponto|desse ponto)/.test(text) && ctx.selected;
    const from: LatLon | null = useSelected ? [ctx.selected!.lat, ctx.selected!.lon] : me;
    if (!from) {
      return {
        text: 'Para encontrar o ativo mais próximo, preciso da sua localização. Toque em **Usar minha localização** e pergunte de novo.',
        actions: [{ kind: 'locate' }],
        facts: 'Localização do usuário indisponível.',
      };
    }
    let pool = tipo ? points.filter((p) => p.tipo === tipo) : points;
    if (feeder) pool = pool.filter((p) => p.alimentador.toUpperCase() === feeder);
    const near = nearest(pool, from, 5);
    if (!near.length) return { text: 'Não encontrei ativos desse tipo no mapa.', facts: 'Nenhum resultado.' };
    const first = near[0];
    return {
      text: `O mais próximo ${useSelected ? 'do ativo selecionado' : 'de você'} é **${first.p.id}** (${assetStyle(first.p.tipo).label}), a **${fmtDistance(first.d)}** em linha reta. Outras opções por perto:`,
      points: near.map((x) => x.p),
      distances: near.map((x) => x.d),
      actions: [{ kind: 'route', point: first.p }],
      auto: { kind: 'select', point: first.p },
      facts: `Origem: ${useSelected ? 'ativo selecionado' : 'usuário'}. Mais próximos: ${near
        .map((x) => `${describePoint(x.p)} a ${fmtDistance(x.d)}`)
        .join('; ')}.`,
    };
  }

  // 4. Código de ativo
  for (const tok of codeCandidates(raw)) {
    const up = tok.toUpperCase();
    const exact = points.filter((p) => p.id.toUpperCase() === up || p.nome.toUpperCase() === up);
    if (exact.length) {
      const p = exact[0];
      const wantsRoute = /(rota|como chego|chegar|ir ate|levar ate|navegar)/.test(text);
      const dist = me ? distanceMeters(me, [p.lat, p.lon]) : null;
      const st = assetStyle(p.tipo);
      const lines = [
        `Encontrei **${p.id}**: ${st.label.toLowerCase()} em **${p.cidade || 'cidade não informada'}**` +
          (p.alimentador ? `, alimentador **${p.alimentador}**` : '') +
          `, base ${baseName(p.base)}.`,
      ];
      const cli = p.attrs['Quantidade de clientes'] || p.attrs['Clientes'];
      if (cli) lines.push(`Atende ${plural(Number(cli) || 0, 'cliente', 'clientes')}.`);
      if (p.attrs['Pot. Instalada (KVA)']) lines.push(`Potência instalada de ${p.attrs['Pot. Instalada (KVA)']} kVA.`);
      if (dist !== null) lines.push(`Fica a ${fmtDistance(dist)} de você em linha reta.`);
      if (exact.length > 1) lines.push(`Há ${exact.length} registros com esse código; mostrei o primeiro.`);
      lines.push(wantsRoute ? 'Toque em **Gerar rota** para abrir o caminho no Google Maps.' : 'Já abri o ativo no mapa.');
      return {
        text: lines.join(' '),
        points: exact.slice(0, 5),
        actions: [{ kind: 'route', point: p }],
        auto: { kind: 'select', point: p },
        facts: `${describePoint(p)}. Atributos: ${JSON.stringify(p.attrs)}.${dist !== null ? ` Distância do usuário: ${fmtDistance(dist)}.` : ''}`,
      };
    }
  }

  // 5. Resumo de alimentador
  if (feeder) {
    const items = points.filter((p) => p.alimentador.toUpperCase() === feeder);
    const byType = countBy(items, (p) => p.tipo).slice(0, 6);
    const cities = countBy(items, (p) => p.cidade || '—');
    const exits = items.filter((p) => p.tipo === 'saida_alimentador');
    const reply: AssistantReply = {
      text:
        `O alimentador **${feeder}** tem ${plural(items.length, 'ativo', 'ativos')} no mapa, em ${cities
          .map(([c]) => c)
          .join(', ')}.\n\n` +
        byType.map(([t, n]) => `- ${assetStyle(t).label}: **${fmtInt(n)}**`).join('\n'),
      points: exits.length ? exits.slice(0, 3) : undefined,
      actions: [{ kind: 'filter', filter: { feeder }, label: `Mostrar só o alimentador ${feeder}` }],
      facts: `Alimentador ${feeder}: ${items.length} ativos; por tipo ${byType
        .map(([t, n]) => `${assetStyle(t).label}=${n}`)
        .join(', ')}; cidades ${cities.map(([c, n]) => `${c}=${n}`).join(', ')}.`,
    };
    return reply;
  }

  // 6. Contagens / estatísticas
  const asksCount = /(quant|total|numero de|contagem|estatistic|resumo|existem|ha quant)/.test(text);
  if (asksCount || ((tipo || city || base) && !/[a-z]{3,}\d|\d{4,}/.test(text))) {
    let items = points;
    const scope: string[] = [];
    if (tipo) items = items.filter((p) => p.tipo === tipo);
    if (city) {
      items = items.filter((p) => p.cidade === city);
      scope.push(`em ${city}`);
    }
    if (base) {
      items = items.filter((p) => p.base === base);
      scope.push(`na base ${baseName(base)}`);
    }
    const what = tipo ? typeLabelPlural(tipo) : 'ativos';
    const where = scope.length ? ` ${scope.join(' ')}` : ' em todo o mapa';
    let detail = '';
    let facts = `${what}${where}: ${items.length}.`;
    if (!tipo) {
      const byType = countBy(items, (p) => p.tipo).slice(0, 8);
      detail = '\n\n' + byType.map(([t, n]) => `- ${assetStyle(t).label}: **${fmtInt(n)}**`).join('\n');
      facts += ` Por tipo: ${byType.map(([t, n]) => `${assetStyle(t).label}=${n}`).join(', ')}.`;
    } else if (!city) {
      const byCity = countBy(items, (p) => p.cidade || '—').slice(0, 8);
      detail = '\n\nPor cidade:\n' + byCity.map(([c, n]) => `- ${c}: **${fmtInt(n)}**`).join('\n');
      facts += ` Por cidade: ${byCity.map(([c, n]) => `${c}=${n}`).join(', ')}.`;
    }
    const actions: AssistantAction[] = [];
    if (tipo || city || base) {
      actions.push({
        kind: 'filter',
        filter: { tipo: tipo ?? undefined, cidade: city ?? undefined, base: base ?? undefined },
        label: 'Mostrar no mapa',
      });
    }
    if (items.length === 0 && tipo) {
      const all = countBy(points.filter((p) => p.tipo === tipo), (p) => p.cidade || '—');
      return {
        text:
          `Não há ${what}${where}.` +
          (all.length
            ? ` No mapa inteiro há ${fmtInt(all.reduce((n, [, c]) => n + c, 0))}, em: ${all
                .map(([c, n]) => `${c} (${fmtInt(n)})`)
                .join(', ')}.`
            : ''),
        actions: [{ kind: 'filter', filter: { tipo }, label: `Ver ${typeLabelPlural(tipo)} no mapa` }],
        facts: `${what}${where}: 0. Distribuição geral: ${all.map(([c, n]) => `${c}=${n}`).join(', ')}.`,
      };
    }
    return {
      text: `Há **${fmtInt(items.length)}** ${what}${where}.${detail}`,
      actions,
      facts,
    };
  }

  // 7. Busca livre
  const results = searchPoints(points, raw.replace(/^(buscar|procurar|encontrar|achar|onde fica|onde esta)\s+/i, ''), 8);
  if (results.length) {
    return {
      text: `Encontrei ${plural(results.length, 'ativo', 'ativos')} para "${raw}". Toque em um deles para abrir no mapa:`,
      points: results,
      facts: `Busca "${raw}": ${results.map(describePoint).join('; ')}.`,
    };
  }

  return {
    text: `Não encontrei nada para "${raw}". ${HELP_TEXT}`,
    facts: 'Nenhum resultado na base local.',
  };
}
