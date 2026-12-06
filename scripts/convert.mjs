import fs from 'fs';
import path from 'path';
import AdmZip from 'adm-zip';

const ROOT = process.cwd();
const KMZ_DIR = ROOT;
const OUT_DIR = path.join(ROOT, 'public', 'data');

// ---------------------------------------------------------------
// City/base metadata
// ---------------------------------------------------------------
const BASES = [
  { file: 'BASE CAMPOS.kmz', slug: 'campos', name: 'Campos dos Goytacazes', uot: 'CAMPOS' },
  { file: 'BASE CANTAGALO.kmz', slug: 'cantagalo', name: 'Cantagalo', uot: 'CANTAGALO' },
  { file: 'BASE ITAPERUNA.kmz', slug: 'itaperuna', name: 'Itaperuna', uot: 'ITAPERUNA' },
  { file: 'BASE MACAÉ.kmz', slug: 'macae', name: 'Macaé', uot: 'MACAE' },
  { file: 'BASE PÁDUA.kmz', slug: 'padua', name: 'Santo Antônio de Pádua', uot: 'PADUA' },
];

const ESTADO = 'RJ';
const REGIAO_MAP = {
  // Norte Fluminense
  'CAMPOS DOS GOYTACAZES': 'Norte Fluminense',
  'SÃO FRANCISCO DE ITABAPOANA': 'Norte Fluminense',
  'SÃO JOÃO DA BARRA': 'Norte Fluminense',
  'CARAPEBUS': 'Norte Fluminense',
  'QUISSAMÃ': 'Norte Fluminense',
  'MACAÉ': 'Norte Fluminense',
  'CONCEIÇÃO DE MACABU': 'Norte Fluminense',
  'CARDOSO MOREIRA': 'Norte Fluminense',
  // Noroeste Fluminense
  'ITAPERUNA': 'Noroeste Fluminense',
  'BOM JESUS DO ITABAPOANA': 'Noroeste Fluminense',
  'NATIVIDADE': 'Noroeste Fluminense',
  'VARRE-SAI': 'Noroeste Fluminense',
  'CAMBUCI': 'Noroeste Fluminense',
  'ITALVA': 'Noroeste Fluminense',
  'LAJE DO MURIAÉ': 'Noroeste Fluminense',
  'SÃO JOSÉ DE UBÁ': 'Noroeste Fluminense',
  'PORCIÚNCULA': 'Noroeste Fluminense',
  'SANTO ANTÔNIO DE PÁDUA': 'Noroeste Fluminense',
  'APERIBÉ': 'Noroeste Fluminense',
  'ITAOCARA': 'Noroeste Fluminense',
  'MIRACEMA': 'Noroeste Fluminense',
  // Serrana
  'CANTAGALO': 'Serrana',
  'TRAJANO DE MORAIS': 'Serrana',
  'NOVA FRIBURGO': 'Serrana',
  'BOM JARDIM': 'Serrana',
  'CACHOEIRAS DE MACACU': 'Serrana',
  'SUMIDOURO': 'Serrana',
  'DUAS BARRAS': 'Serrana',
  'SANTA MARIA MADALENA': 'Serrana',
  'SÃO SEBASTIÃO DO ALTO': 'Serrana',
  'TERESÓPOLIS': 'Serrana',
  'PETRÓPOLIS': 'Serrana',
  // Baixadas Litorâneas
  'RIO DAS OSTRAS': 'Baixadas Litorâneas',
  'CABO FRIO': 'Baixadas Litorâneas',
  'ARRAIAL DO CABO': 'Baixadas Litorâneas',
  'BÚZIOS': 'Baixadas Litorâneas',
  'CASIMIRO DE ABREU': 'Baixadas Litorâneas',
  'SILVA JARDIM': 'Baixadas Litorâneas',
  'SÃO PEDRO DA ALDEIA': 'Baixadas Litorâneas',
  'IGUABA GRANDE': 'Baixadas Litorâneas',
  'ARARUAMA': 'Baixadas Litorâneas',
};

const MUNI_NORMALIZE = {
  'S.FRANCISCO DO ITABAPOANA': 'SÃO FRANCISCO DE ITABAPOANA',
  'SÃO FRANCISCO DO ITABAPOANA': 'SÃO FRANCISCO DE ITABAPOANA',
  'SAO FRANCISCO DO ITABAPOANA': 'SÃO FRANCISCO DE ITABAPOANA',
  'SAO JOAO DA BARRA': 'SÃO JOÃO DA BARRA',
  'SÃO JOAO DA BARRA': 'SÃO JOÃO DA BARRA',
  'VARRE SAI': 'VARRE-SAI',
  'MURIAE': 'MURIAÉ',
  'LAJE DO MURIAE': 'LAJE DO MURIAÉ',
  'SAO JOSE DE UBA': 'SÃO JOSÉ DE UBÁ',
  'PORCIUNCULA': 'PORCIÚNCULA',
  'SANTANA DE PADUA': 'SANTO ANTÔNIO DE PÁDUA',
  'APERIBE': 'APERIBÉ',
  'MACAÉ': 'MACAÉ',
  'MACAE': 'MACAÉ',
  'CARDOSO MOREIRA': 'CARDOSO MOREIRA',
  'PADUA': 'SANTO ANTÔNIO DE PÁDUA',
  'SANTO ANTONIO DE PADUA': 'SANTO ANTÔNIO DE PÁDUA',
  'CANTAGALO': 'CANTAGALO',
  'ITAPERUNA': 'ITAPERUNA',
  'CAMPOS DOS GOYTACAZES': 'CAMPOS DOS GOYTACAZES',
  'CAMPOS': 'CAMPOS DOS GOYTACAZES',
};

function normalizeMuni(raw) {
  if (!raw) return '';
  let s = String(raw).trim().toUpperCase();
  s = s.replace(/\s+/g, ' ');
  if (MUNI_NORMALIZE[s]) return MUNI_NORMALIZE[s];
  return s;
}

function regionOf(cidade) {
  if (!cidade) return '';
  return REGIAO_MAP[String(cidade).toUpperCase()] || '';
}

function titleCaseCity(cidade) {
  if (!cidade) return '';
  const known = REGIAO_MAP[String(cidade).toUpperCase()];
  if (!known) return cidade;
  // Title-case the canonical city name
  return String(cidade)
    .toLowerCase()
    .split(' ')
    .map(w => (w === 'de' || w === 'do' || w === 'da' || w === 'dos' || w === 'das' || w === 'e') ? w : w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

// ---------------------------------------------------------------
// Type classification
// ---------------------------------------------------------------
// Canonical type keys with metadata (label, color, short label)
const TYPES = {
  cd: { key: 'cd', label: 'Centro de Distribuição', short: 'CD', color: '#1D4ED8', order: 1 },
  chave_fusivel: { key: 'chave_fusivel', label: 'Chave Fusível', short: 'CF', color: '#EA580C', order: 2 },
  chave_fusivel_lamina: { key: 'chave_fusivel_lamina', label: 'Chave Fusível Lâmina', short: 'CFL', color: '#C2410C', order: 3 },
  chave_fusivel_religadora: { key: 'chave_fusivel_religadora', label: 'Chave Fusível Religadora', short: 'CFR', color: '#B45309', order: 4 },
  chave_faca: { key: 'chave_faca', label: 'Chave Faca', short: 'CFA', color: '#DC2626', order: 5 },
  chave_na: { key: 'chave_na', label: 'Chave NA', short: 'NA', color: '#9F1239', order: 6 },
  chave_op_carga: { key: 'chave_op_carga', label: 'Chave de Operação em Carga', short: 'COC', color: '#0E7490', order: 7 },
  ctl: { key: 'ctl', label: 'Chave Telecomandada (CTL)', short: 'CTL', color: '#7C3AED', order: 8 },
  religador: { key: 'religador', label: 'Religador', short: 'REL', color: '#15803D', order: 9 },
  regulador: { key: 'regulador', label: 'Regulador de Tensão', short: 'REG', color: '#0F766E', order: 10 },
  seccionalizador: { key: 'seccionalizador', label: 'Seccionalizador', short: 'SEC', color: '#4D7C0F', order: 11 },
  fusesaver: { key: 'fusesaver', label: 'Fusesaver', short: 'FS', color: '#BE185D', order: 12 },
  tripsaver: { key: 'tripsaver', label: 'TripSaver', short: 'TS', color: '#A21CAF', order: 13 },
  saida_alimentador: { key: 'saida_alimentador', label: 'Saída do Alimentador', short: 'SA', color: '#0B3D91', order: 14 },
  torre_at: { key: 'torre_at', label: 'Torre de Linha de Transmissão', short: 'LT', color: '#475569', order: 15 },
  ponto: { key: 'ponto', label: 'Ponto Elétrico', short: 'PT', color: '#64748B', order: 16 },
};

// Normalized description/equipamento string -> canonical key
const DESC_TO_KEY = {
  'centro de distribuição': 'cd',
  'chave fusível': 'chave_fusivel',
  'chave fusível lâmina': 'chave_fusivel_lamina',
  'chave fusível religadora': 'chave_fusivel_religadora',
  'chave fusível religadora na': 'chave_fusivel_religadora',
  'chave faca': 'chave_faca',
  'chave na': 'chave_na',
  'chave de operação em carga': 'chave_op_carga',
  'chave op carga': 'chave_op_carga',
  'chave op carga na': 'chave_op_carga',
  'ctl': 'ctl',
  'ctl na': 'ctl',
  'religador': 'religador',
  'religador de rede': 'religador',
  'religador de rede na': 'religador',
  'regulador de tensão': 'regulador',
  'regulador de tensão na': 'regulador',
  'seccionalizador': 'seccionalizador',
  'seccionador': 'seccionalizador',
  'fusesaver': 'fusesaver',
  'tripsaver': 'tripsaver',
  'saída do alimentador': 'saida_alimentador',
  'saida do alimentador': 'saida_alimentador',
  'fusível na': 'chave_fusivel',
  'fusível lâmina na': 'chave_fusivel_lamina',
  'ponto elétrico': 'ponto',
};

// Modelo (CAMPOS) -> canonical key
const MODELO_TO_KEY = {
  'RELIGADORA': 'religador',
  'RG DAT': 'religador',
  'RG DAT ' : 'religador',
  'CTL': 'ctl',
  'LAMINA': 'chave_fusivel_lamina',
  'DEF-FUS': 'chave_fusivel',
  'DEF.ISTR': 'chave_fusivel',
  'DEF-ISTR': 'chave_fusivel',
  'DEF.SEC': 'seccionalizador',
  'DEF-SECC': 'seccionalizador',
  'DEF-C_FACA': 'chave_faca',
  'DEF-C FACA': 'chave_faca',
  'DEF-C_FACA ': 'chave_faca',
  'FUSESAVER': 'fusesaver',
  'BYPASS 400A': 'chave_op_carga',
};

function classifyByFolder(subfolder) {
  if (!subfolder) return null;
  const k = subfolder.trim().toLowerCase();
  return DESC_TO_KEY[k] || null;
}

function classifyByDescription(rawDesc) {
  if (!rawDesc) return null;
  const k = rawDesc.trim().toLowerCase().replace(/\s+/g, ' ');
  return DESC_TO_KEY[k] || null;
}

function classifyByModelo(modelo) {
  if (!modelo) return null;
  const k = String(modelo).trim().toUpperCase();
  if (MODELO_TO_KEY[k]) return MODELO_TO_KEY[k];
  // Numeric fuse ratings (e.g., 6K, 10K, 25K, 400.0, 630.0, 1H, 3h, 15-16-800...)
  if (/^(\d+(\.\d+)?\s*[KkHh]$|\d{3,}\.\d$|^\d+(\.\d+)?$|^[\dhx]+-\d+-\d+)/.test(k)) return 'chave_fusivel';
  return 'ponto';
}

function classify(place, folderSub, descData = {}) {
  // Priority: subfolder (ITAPERUNA/MACAÉ structured files)
  if (folderSub) {
    const t = classifyByFolder(folderSub);
    if (t) return t;
  }
  // Description "Descrição" (plain format) or "Equipamento" (bold format)
  const descField = descData['Descrição'] || descData['Equipamento'] || '';
  if (descField) {
    const t = classifyByDescription(descField);
    if (t) return t;
  }
  // CAMPOS Modelo
  const modelo = place.data.Modelo || '';
  if (modelo) {
    const t = classifyByModelo(modelo);
    if (t) return t;
  }
  // Torre de LT detection from schema
  if (place.data.Nome_LINHA || place.data['Nome_LINHA']) return 'torre_at';
  return 'ponto';
}

// ---------------------------------------------------------------
// KML parsing
// ---------------------------------------------------------------
function parseKml(content) {
  const styleIcon = new Map();
  const styleRe = /<Style\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/Style>/g;
  let m;
  while ((m = styleRe.exec(content))) {
    const hrefM = /<href>([^<]*)<\/href>/.exec(m[2]);
    if (hrefM) styleIcon.set(m[1], hrefM[1].trim());
  }
  const styleMapTo = new Map();
  const smRe = /<StyleMap\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/StyleMap>/g;
  while ((m = smRe.exec(content))) {
    const pairs = [...m[2].matchAll(/<key>normal<\/key>[\s\S]*?<styleUrl>#([^<]+)<\/styleUrl>/g)];
    if (pairs.length) styleMapTo.set(m[1], pairs[0][1]);
  }
  function resolveIcon(styleUrl) {
    if (!styleUrl) return null;
    let key = styleUrl.replace(/^#/, '');
    if (styleMapTo.has(key)) key = styleMapTo.get(key);
    return styleIcon.get(key) || null;
  }

  const folderStack = [];
  const tokenRe =
    /<Folder>\s*<name>([^<]*)<\/name>|<\/Folder>|<Placemark\b[^>]*>|<\/Placemark>|<name>([^<]*)<\/name>|<styleUrl>([^<]*)<\/styleUrl>|<coordinates>([\s\S]*?)<\/coordinates>|<Point\b|<LineString\b|<LinearRing\b|<Polygon\b|<MultiGeometry\b|<description>[\s\S]*?<!\[CDATA\[([\s\S]*?)\]\]><\/description>|<description>([\s\S]*?)<\/description>|<SimpleData name="([^"]*)">([^<]*)<\/SimpleData>/g;

  const places = [];
  let cur = null;
  let token;
  while ((token = tokenRe.exec(content)) !== null) {
    const t = token[0];
    if (t.startsWith('<Folder>')) folderStack.push(token[1].trim());
    else if (t === '</Folder>') folderStack.pop();
    else if (t.startsWith('<Placemark')) {
      cur = {
        folder: [...folderStack],
        name: '', styleUrl: '', icon: null,
        geomParts: [], // {type:'Point'|'LineString'|'LinearRing', coords:'...'}
        data: {}, descHtml: '',
        hasPoint: false, hasLine: false, hasPoly: false, hasMulti: false,
      };
    } else if (t === '</Placemark>') {
      if (cur) { cur.icon = cur.styleUrl ? resolveIcon(cur.styleUrl) : null; places.push(cur); cur = null; }
    } else if (token[2] !== undefined) { if (cur) cur.name = token[2].trim(); }
    else if (token[3] !== undefined) { if (cur) cur.styleUrl = token[3].trim(); }
    else if (token[4] !== undefined) {
      if (cur) {
        const last = cur.geomParts[cur.geomParts.length - 1];
        if (last && !last.coords) last.coords = token[4].trim();
      }
    } else if (t.startsWith('<Point')) { if (cur) { cur.hasPoint = true; cur.geomParts.push({ type: 'Point', coords: '' }); } }
    else if (t.startsWith('<LineString')) { if (cur) { cur.hasLine = true; cur.geomParts.push({ type: 'LineString', coords: '' }); } }
    else if (t.startsWith('<LinearRing')) { if (cur) { cur.hasPoly = true; cur.geomParts.push({ type: 'LinearRing', coords: '' }); } }
    else if (t.startsWith('<Polygon')) { if (cur) { cur.hasPoly = true; } }
    else if (t.startsWith('<MultiGeometry')) { if (cur) cur.hasMulti = true; }
    else if (token[5] !== undefined) { if (cur) cur.descHtml = token[5]; }
    else if (token[6] !== undefined) { if (cur && !cur.descHtml) cur.descHtml = token[6]; }
    else if (token[7] !== undefined) { if (cur) cur.data[token[7]] = token[8].trim(); }
  }
  return places;
}

function parseDescription(html) {
  const out = {};
  if (!html) return out;
  // Bold format: <b>Equipamento:</b> value<br>
  const boldRe = /<b>([^<]+?):\s*<\/b>\s*([\s\S]*?)(?=<br|<\/b>|$)/g;
  let m;
  let boldCount = 0;
  while ((m = boldRe.exec(html))) {
    boldCount++;
    const k = m[1].trim();
    const v = m[2].trim();
    out[k] = (out[k] ? out[k] + ' | ' : '') + v;
  }
  if (boldCount > 0) return out;
  // Plain format: "Ponto Elétrico: X<br> <br>Descrição: Y<br>..."
  const plainRe = /([^:\n<]+):\s*([\s\S]*?)(?=<br|$)/g;
  while ((m = plainRe.exec(html))) {
    const k = m[1].trim().replace(/^br>\s*/, '').trim();
    if (!k) continue;
    const v = m[2].trim();
    out[k] = (out[k] ? out[k] + ' | ' : '') + v;
  }
  return out;
}

// coordinates string -> [lon,lat]
function parsePointCoords(s) {
  const parts = s.trim().split(/[\s,]+/).filter(Boolean);
  if (parts.length < 2) return null;
  const lon = parseFloat(parts[0]);
  const lat = parseFloat(parts[1]);
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
  return [Number(lon.toFixed(5)), Number(lat.toFixed(5))];
}

function parseLineCoords(s) {
  const coords = [];
  for (const chunk of s.trim().split(/\s+/).filter(Boolean)) {
    const parts = chunk.split(',');
    if (parts.length >= 2) {
      const lon = parseFloat(parts[0]);
      const lat = parseFloat(parts[1]);
      if (Number.isFinite(lon) && Number.isFinite(lat)) coords.push([Number(lon.toFixed(5)), Number(lat.toFixed(5))]);
    }
  }
  return coords;
}

function buildGeometry(place) {
  // Prefer a single Point; else lines/polygons
  const pointPart = place.geomParts.find(p => p.type === 'Point' && p.coords);
  if (pointPart) {
    const coord = parsePointCoords(pointPart.coords);
    if (coord) return { type: 'Point', coordinates: coord };
  }
  const lineParts = place.geomParts.filter(p => p.type === 'LineString' && p.coords);
  if (lineParts.length) {
    if (lineParts.length === 1) {
      const coords = parseLineCoords(lineParts[0].coords);
      if (coords.length >= 2) return { type: 'LineString', coordinates: coords };
    } else {
      const ls = lineParts.map(p => parseLineCoords(p.coords)).filter(c => c.length >= 2);
      if (ls.length) return { type: 'MultiLineString', coordinates: ls };
    }
  }
  const rings = place.geomParts.filter(p => p.type === 'LinearRing' && p.coords).map(p => parseLineCoords(p.coords)).filter(r => r.length >= 4);
  if (rings.length) {
    return { type: 'Polygon', coordinates: rings.length === 1 ? rings : [rings[0], ...rings.slice(1)] };
  }
  return null;
}

// ---------------------------------------------------------------
// Main conversion
// ---------------------------------------------------------------
function convertBase(base) {
  const zip = new AdmZip(path.join(KMZ_DIR, base.file));
  let kmlEntry = zip.getEntries().find(e => /\.kml$/i.test(e.entryName));
  if (!kmlEntry) {
    const doc = zip.getEntries().find(e => e.entryName.toLowerCase().includes('doc'));
    kmlEntry = doc;
  }
  const content = kmlEntry.getData().toString('utf8');
  const places = parseKml(content);
  console.log(`  ${base.file}: ${places.length} placemarks parsed`);

  const features = [];
  const lines = [];
  const polys = [];

  for (const p of places) {
    const geom = buildGeometry(p);
    if (!geom) continue;

    const descData = parseDescription(p.descHtml);

    // Folder-based sub-category (last folder name, for structured files)
    const subfolder = p.folder.length ? p.folder[p.folder.length - 1] : '';

    // Coordinates in description may hold lat,lon
    let descCoord = null;
    const coordRaw = descData['Coord'] || descData['Coordenada'];
    if (coordRaw) {
      const mm = String(coordRaw).match(/(-?\d+[.,]\d+)\s*[;,]\s*(-?\d+[.,]\d+)/);
      if (mm) {
        const lat = parseFloat(mm[1].replace(',', '.'));
        const lon = parseFloat(mm[2].replace(',', '.'));
        if (Number.isFinite(lat) && Number.isFinite(lon)) descCoord = [Number(lon.toFixed(5)), Number(lat.toFixed(5))];
      }
    }

    const isPoint = geom.type === 'Point';
    if (isPoint) {
      const muni = normalizeMuni(p.data['Municipio'] || p.data['MUNICIPIO'] || descData['Município'] || '');
      const baseName = base.name;
      const cidade = titleCaseCity(muni || baseName);
      const regiao = regionOf(cidade);

      // use description coordinate if geometry coordinate missing
      let coords = geom.coordinates;
      if (!coords) coords = descCoord;
      if (!coords) continue;
      // Skip points with invalid/unlocated coordinates (e.g. 0,0 from source KML)
      const isLocated =
        Number.isFinite(coords[0]) &&
        Number.isFinite(coords[1]) &&
        coords[0] !== 0 &&
        coords[1] !== 0 &&
        coords[1] >= -33.7 &&
        coords[1] <= 5.3 &&
        coords[0] >= -74 &&
        coords[0] <= -25;
      if (!isLocated) continue;

      const tipoKey = classify(p, subfolder, descData);
      const tipo = TYPES[tipoKey] || TYPES.ponto;

      // id / code
      const id = p.data['COD_ID'] || p.data['ID'] || p.data['id'] || p.data['Id_1'] || p.data['id_2'] || p.data['cod_id'] || p.name || '';
      const nome = p.data['Nome'] || p.data['Name'] || descData['Ponto Elétrico'] || p.name || '';
      const alimentador = p.data['Alim'] || p.data['Alimentado'] || p.data['alim'] || '';
      const modelo = p.data['Modelo'] || '';
      const estadoOp = p.data['Estado'] || '';
      const tensao = p.data['Tensao'] || p.data['TENSAO'] || p.data['tension'] || descData['Tensão'] || '';
      const potencia = p.data['Potencia'] || descData['Potencia'] || '';

      // Merge all attributes: simpleData + description
      const attrs = {};
      const seenKeys = new Set();
      for (const [k, v] of Object.entries(p.data)) {
        if (v === '' ) continue;
        attrs[k] = v;
        seenKeys.add(k);
      }
      for (const [k, v] of Object.entries(descData)) {
        if (!seenKeys.has(k) && v) attrs[k] = v;
      }

      const properties = {
        id: String(id),
        nome: String(nome),
        tipo: tipo.key,
        cidade,
        estado: ESTADO,
        regiao,
        base: base.uot,
        alimentador: String(alimentador || ''),
        modelo: String(modelo || ''),
        estado_op: String(estadoOp || ''),
        tensao: String(tensao || ''),
        potencia: String(potencia || ''),
        endereco: '',
        lat: coords[1],
        lon: coords[0],
        fonte: base.slug,
        attrs,
      };

      features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: coords }, properties });
    } else if (geom.type === 'LineString' || geom.type === 'MultiLineString') {
      const muni = normalizeMuni(p.data['Municipio'] || p.data['MUNICIPIO'] || '');
      const baseName = base.name;
      const cidade = titleCaseCity(muni || baseName);
      const regiao = regionOf(cidade);
      const attrs = {};
      for (const [k, v] of Object.entries(p.data)) if (v !== '') attrs[k] = v;
      lines.push({
        type: 'Feature',
        geometry: geom,
        properties: {
          nome: p.name,
          cidade,
          estado: ESTADO,
          regiao,
          base: base.uot,
          alimentador: p.name,
          tensao: p.data['Tensao'] || p.data['TENSAO'] || p.data['tension'] || '',
          condutor: p.data['Condutor'] || p.data['Tipo_Condu'] || p.data['conductor'] || '',
          comprimento: p.data['Comprimento'] || p.data['Compriment'] || p.data['comp'] || '',
          tipo_rede: p.data['TipoRede'] || p.data['TIPO_REDE'] || p.data['tipo_ubic'] || '',
          fonte: base.slug,
          attrs,
        },
      });
    } else if (geom.type === 'Polygon') {
      polys.push({ type: 'Feature', geometry: geom, properties: { nome: p.name, base: base.uot, tipo: subfolder || 'Área', fonte: base.slug } });
    }
  }

  return { features, lines, polys };
}

// ---------------------------------------------------------------
// Aggregate + write
// ---------------------------------------------------------------
// Compact point feature: { c:[lon,lat], p:[id,nome,tipo,cidade,regiao,base,alim,modelo,estado,tensao,potencia], a?:{extra attrs} }
function compactPoint(f) {
  const x = f.properties;
  const rec = {
    c: f.geometry.coordinates,
    p: [x.id, x.nome, x.tipo, x.cidade, x.regiao, x.base, x.alimentador, x.modelo, x.estado_op, x.tensao, x.potencia],
  };
  const extra = Object.entries(x.attrs || {}).filter(([k]) => !['ID','Potencia','UOT','Municipio','Alim','Nome','Modelo','Estado','Tensao','TENSAO','Coord','Coordenada','Município'].includes(k));
  if (extra.length) rec.a = Object.fromEntries(extra);
  return rec;
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const all = { points: {}, lines: {}, polys: {} };
const typeCounts = {};
const cityCounts = {};
const regionCounts = {};
let totalPoints = 0;
let totalLines = 0;

for (const base of BASES) {
  console.log(`\nConverting ${base.file}...`);
  const { features, lines, polys } = convertBase(base);
  all.points[base.slug] = features;
  all.lines[base.slug] = lines;
  all.polys[base.slug] = polys;
  totalPoints += features.length;
  totalLines += lines.length;

  // Slim lines: coordinates + key props only (drop bulky attrs)
  const slimLines = lines.map(f => ({
    c: f.geometry.coordinates,
    p: [f.properties.alimentador, f.properties.tensao, f.properties.condutor, f.properties.comprimento, f.properties.tipo_rede],
  }));
  fs.writeFileSync(path.join(OUT_DIR, `lines.${base.slug}.json`), JSON.stringify({ type: 'LineCollection', features: slimLines }));
  fs.writeFileSync(path.join(OUT_DIR, `lines.${base.slug}.geojson.json`), JSON.stringify({ type: 'FeatureCollection', features: lines }));

  // Stats
  for (const f of features) {
    typeCounts[f.properties.tipo] = (typeCounts[f.properties.tipo] || 0) + 1;
    cityCounts[f.properties.cidade] = (cityCounts[f.properties.cidade] || 0) + 1;
    const r = f.properties.regiao || 'Indefinida';
    regionCounts[r] = (regionCounts[r] || 0) + 1;
  }
}

// Combined compact points index for search + full map (all cities)
const allPointsCompact = {
  v: 1,
  schema: ['id', 'nome', 'tipo', 'cidade', 'regiao', 'base', 'alimentador', 'modelo', 'estado_op', 'tensao', 'potencia'],
  features: Object.values(all.points).flat().map(compactPoint),
};
fs.writeFileSync(path.join(OUT_DIR, 'points.all.json'), JSON.stringify(allPointsCompact));

const meta = {
  app: 'IEM — Indica Electric Map',
  generatedAt: new Date().toISOString(),
  estado: ESTADO,
  totalPoints,
  totalLines,
  bases: BASES.map(b => ({ slug: b.slug, name: b.name, uot: b.uot, file: b.file, points: all.points[b.slug].length, lines: all.lines[b.slug].length })),
  types: TYPES,
  countsByType: typeCounts,
  countsByCity: cityCounts,
  countsByRegion: regionCounts,
};
fs.writeFileSync(path.join(OUT_DIR, 'meta.json'), JSON.stringify(meta));

// Remove per-base point GeoJSON (redundant with points.all.json)
for (const base of BASES) {
  const p = path.join(OUT_DIR, `points.${base.slug}.json`);
  if (fs.existsSync(p)) fs.unlinkSync(p);
  const g = path.join(OUT_DIR, `lines.${base.slug}.geojson.json`);
  if (fs.existsSync(g)) fs.unlinkSync(g);
}

console.log('\n==============================================');
console.log('Total points:', totalPoints);
console.log('Total lines:', totalLines);
console.log('By type:');
for (const [k, v] of Object.entries(typeCounts).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${(TYPES[k]?.label || k).padEnd(42)} ${v}`);
}
console.log('By city:');
for (const [k, v] of Object.entries(cityCounts).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${k.padEnd(42)} ${v}`);
}
console.log('By region:');
for (const [k, v] of Object.entries(regionCounts).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${k.padEnd(42)} ${v}`);
}
console.log('\nWrote files to', OUT_DIR);
