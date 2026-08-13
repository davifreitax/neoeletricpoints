// Mapeamento estético: cada tipo de ponto elétrico tem um formato único no
// mapa (identificável antes do clique). Não altera dados nem funcionalidades.

export const TYPE_SHAPES: Record<string, string> = {
  cd: 'square',
  chave_fusivel: 'tri-up',
  chave_fusivel_lamina: 'diamond',
  chave_fusivel_religadora: 'pentagon',
  chave_faca: 'tri-down',
  chave_na: 'hexagon',
  chave_op_carga: 'octagon',
  ctl: 'star',
  religador: 'bolt',
  regulador: 'pill',
  seccionalizador: 'ring',
  fusesaver: 'shield',
  tripsaver: 'cross',
  saida_alimentador: 'arrow',
  torre_at: 'tower',
  ponto: 'burst',
};

export function shapeForType(key: string): string {
  return TYPE_SHAPES[key] || 'circle';
}
