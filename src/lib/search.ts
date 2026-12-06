import type { PointInfo } from './types';
import { normalize } from './text';

/**
 * Busca global por código, nome, alimentador, cidade ou base. Resultados com
 * código exato vêm primeiro, depois os que começam com o termo e por fim os
 * que apenas o contêm.
 */
export function searchPoints(points: PointInfo[], query: string, limit = 60): PointInfo[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const terms = q.split(/\s+/).filter(Boolean);
  const exact: PointInfo[] = [];
  const prefix: PointInfo[] = [];
  const rest: PointInfo[] = [];
  for (const p of points) {
    let ok = true;
    for (const t of terms) {
      if (!p.key.includes(t)) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const id = p.id.toLowerCase();
    if (id === q) exact.push(p);
    else if (id.startsWith(q) || normalize(p.nome).startsWith(q)) {
      if (prefix.length < limit) prefix.push(p);
    } else if (rest.length < limit) rest.push(p);
    if (exact.length >= limit) break;
  }
  return [...exact, ...prefix, ...rest].slice(0, limit);
}
