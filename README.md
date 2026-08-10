# NEP — Neo Electric Points

Visualizador web para consulta de pontos e ativos elétricos do Estado do Rio de Janeiro,
originados de bases KMZ e exibidos em mapa interativo com clustering, filtros, busca e rotas.

![Preview do mapa](public/ícone.png)

> Desenvolvido com [Next.js 16](https://nextjs.org), [React 19](https://react.dev),
> [Leaflet](https://leafletjs.com) + [Supercluster](https://github.com/mapbox/supercluster),
> [Tailwind CSS 4](https://tailwindcss.com) e [TypeScript](https://www.typescriptlang.org).
>
> Dados servidos via tiles do OpenStreetMap (camada base online) + JSON embutido.

---

## 🚀 Demo

[Deploy na Vercel] — _(adicionar link após o primeiro deploy)_

---

## 📦 Sobre

O NEP carrega dados reais de 5 bases KMZ do estado do RJ (Campos, Cantagalo, Itaperuna,
Macaé e Santo Antônio de Pádua) e os exibe sobre um mapa interativo:

- **96.305 pontos** elétricos (chaves, religadores, CTLs, torres, etc.);
- **196.613 linhas** de rede de distribuição, coloridas por base;
- Busca por código/nome/cidade/alimentador que cruza **todos os tipos** de ativos;
- Filtros de tipos e visualização de linhas por base;
- Estatísticas por tipo, cidade e região;
- Geolocalização (origem de rotas) e botões de rota no Google Maps;
- Clustering escalável (Supercluster) e pinos coloridos por tipo de ativo.

---

## 🗺️ Arquitetura

```
src/
  app/
    layout.tsx          # shell + global CSS (Leaflet CSS + Tailwind)
    page.tsx            # ponto de entrada (<MapAppClient/>)
    favicon.ico         # favicon (16–256px, square)
  components/map/
    MapApp.tsx          # estado + lógica + renderização Leaflet (container)
    MapAppClient.tsx    # wrapper client com `ssr:false`
    Sidebar.tsx         # painel lateral (filtros, busca, stats, geolocalização)
    PointPopup.tsx      # popup do ponto (Google Maps / rota / coordenadas)
    OfflineTileLayer    # (removido — volta ao TileLayer OSM online)
  lib/
    data.ts             # fetchers (fetchMeta/fetchPoints/fetchLines) + decodificadores
    types.ts            # interfaces de domínio

scripts/
  convert.mjs           # conversor KMZ -> dados JSON (adm-zip + parser KML)

public/
  data/
    meta.json           # metadados + estatísticas
    points.all.json     # índice compacto de todos os pontos (22.9 MB)
    lines.<base>.json   # linhas por base, formato slim (3–9 MB cada)
```

### Pipeline de dados

```
BASE *.kmz  ──▶  scripts/convert.mjs  ──▶  public/data/*.json
  (KML)          (parse KML, normaliza cidades,
                                    filtra 0,0, valida bounding-box,
                                    agrupa por tipo/cidade/região)
```

Formato compacto de pontos (`points.all.json`):

```jsonc
{
  "v": 1,
  "schema": ["id","nome","tipo","cidade","regiao","base","alimentador",
             "modelo","estado_op","tensao","potencia"],
  "features": [
    { "c": [lon, lat], "p": [id, nome, tipo, ...], "a": { attrs? } }
  ]
}
```

---

## ▶️ Rodar localmente

Requisitos: [Node.js 20+](https://nodejs.org) e npm.

```bash
git clone <repo>
cd <repo>
npm install
npm run dev
# http://localhost:3000
```

## 🏗️ Build de produção

```bash
npm run build   # compila + type-check (Next 16 + Turbopack)
npm run lint    # ESLint
npm start       # servidor de produção local
```

## 📊 Reconstruir os dados

Se houver novas bases KMZ na raiz do projeto:

```bash
node scripts/convert.mjs   # roda da raiz; lê *.kmz e escreve public/data/*
```

> O conversor usa `process.cwd()` como diretório raiz e descarta pontos com
> coordenadas `0,0` (presentes no fonte) ou fora do bounding box do RJ.

---

## ☁️ Deploy (Vercel)

O projeto está configurado para deploy direto na Vercel:

1. Conecte o repositório ao painel da Vercel (importação automática detecta Next.js);
2. Build command: `npm run build` · Output dir: `.next`;
3. Nenhuma variável de ambiente obrigatória (arquivo `.env.example` incluído como
   referência opcional para customizações futuras).

---

## 🔧 Configurações

| Arquivo | Descrição |
|---|---|
| `next.config.ts` | Next.js 16 padrão |
| `tailwind.config.* / postcss.config.*` | Tailwind CSS 4 |
| `capacitor.config.ts` | _(removido — foco webapp)_ |

## 📄 Licença

Projeto interno — NEO. Dados com origem em bases KMZ proprietárias do cliente.
