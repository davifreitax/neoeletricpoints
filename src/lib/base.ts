/**
 * Prefixo do site. Vazio no cPanel (site na raiz do domínio). Para publicar
 * numa subpasta (ex.: GitHub Pages), gere o build com
 * NEXT_PUBLIC_BASE_PATH=/nome-da-pasta.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export const asset = (path: string) => `${BASE_PATH}${path}`;
