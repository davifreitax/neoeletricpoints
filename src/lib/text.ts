/** Minúsculas e sem acentos — base de toda comparação de texto do IEM. */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function fmtInt(n: number): string {
  return n.toLocaleString('pt-BR');
}

export function fmtCoord(v: number): string {
  return v.toFixed(6);
}

export function titleCase(s: string): string {
  return s
    .toLowerCase()
    .replace(/(^|\s|-)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/\b(De|Da|Do|Dos|Das|E)\b/g, (m) => m.toLowerCase());
}
