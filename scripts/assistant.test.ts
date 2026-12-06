// Teste rápido do motor do assistente com os dados reais.
// Uso: npm run test:assistant
import { readFileSync } from 'node:fs';
import { decodePoint } from '../src/lib/data';
import { answer } from '../src/lib/assistant';
import { searchPoints } from '../src/lib/search';
import { parseCoordinates } from '../src/lib/geo';
import type { PointInfo } from '../src/lib/types';

const root = new URL('../public/data/', import.meta.url).pathname;
const meta = JSON.parse(readFileSync(root + 'meta.json', 'utf8'));
const t0 = Date.now();
const points: PointInfo[] = JSON.parse(readFileSync(root + 'points.all.json', 'utf8')).features.map(decodePoint);
console.log('decodificação:', Date.now() - t0, 'ms', points.length, 'ativos');

const ctx = { points, meta, me: [-21.539, -42.18] as [number, number], selected: null };
const perguntas = [
  'oi',
  'MC22914',
  'como chego no CG2165',
  'religador mais próximo de mim',
  'Quantos transformadores há em Pádua?',
  'Resumo do alimentador VAS02',
  'O que é uma chave NA?',
  'quantas chaves fusíveis na base itaperuna',
  '-21.53, -42.18',
  'religadores na cidade de Macaé',
  'quantos ativos',
  'xyzabc',
  'torres em campos',
  'VIN01',
  'chave faca mais perto',
];
let falhas = 0;
for (const q of perguntas) {
  const t = Date.now();
  const r = answer(q, ctx);
  console.log(`\n> ${q}  (${Date.now() - t} ms)`);
  console.log(r.text.slice(0, 320));
  if (r.points) console.log('  ativos:', r.points.slice(0, 3).map((p) => `${p.id}/${p.tipo}`).join(', '));
  if (r.actions) console.log('  ações:', r.actions.map((a) => a.kind + ('label' in a ? `:${a.label}` : '')).join(', '));
  if (!r.text) falhas++;
}
const t1 = Date.now();
console.log('\nbusca mc229:', searchPoints(points, 'mc229').length, '| vas02:', searchPoints(points, 'vas02').length, `(${Date.now() - t1} ms)`);
console.log('coordenadas:', parseCoordinates('-21,53 -42,18'), parseCoordinates('-42.18, -21.53'), parseCoordinates('MC22914'), parseCoordinates('123 456'));
process.exit(falhas ? 1 : 0);
