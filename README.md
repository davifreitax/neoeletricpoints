# NEP — NEO ELETRIC POINTS

Visualizador web para consulta de **pontos e ativos elétricos** do estado do Rio de Janeiro,
originados de **bases KMZ** e exibidos em um mapa interativo com clustering, filtros por tipo,
busca global, linhas de rede e geração de rotas.

> **Stack:** [Next.js 16](https://nextjs.org) + [React 19](https://react.dev) +
> [Leaflet](https://leafletjs.com) + [Supercluster](https://github.com/mapbox/supercluster) +
> [Tailwind CSS 4](https://tailwindcss.com) + [TypeScript](https://www.typescriptlang.org).
> Camada de mapa: tiles do OpenStreetMap. Dados: JSON estáticos servidos em `public/data`.

---

## 🚀 Demo

Aplicação online com deploy contínuo na Vercel (push em `main`):

**https://neo-eletric-points.vercel.app**

---

## 📦 Conceito

O NEP recebe **bases KMZ** (KML compactado) fornecidas em formato proprietário, converte cada
base em JSON otimizado e publica um mapa interativo dos ativos elétricos. O objetivo é dar
visibilidade rápida a chaves, religadores, CTLs, torres de transmissão, saídas de alimentadores
e pontos elétricos comuns, com busca por código/nome/cidade/alimentador e navegação até cada ativo.

Os dados são agregados em **camadas** de vizualização:

- **Visão estadual (zoom < 12):** pontos agrupados em clusters (Supercluster), evitando
  poluição visual e mantendo a performance mesmo com ~96 mil pontos.
- **Visão de cidade/região (zoom ≥ 12):** cada ponto é renderizado individualmente, com ícone
  próprio por tipo e tamanho que cresce conforme o zoom. Linhas de conexão (mesmo alimentador)
  aparecem automaticamente nesse nível de detalhe.

---

## 🗺️ Bases importadas

O dataset atual contém **5 bases** do estado do RJ (gerado em `2026-08-10`):

| Base | UOT | Arquivo KMZ | Pontos | Linhas |
|---|---|---|---|---|
| Campos dos Goytacazes | CAMPOS | `BASE CAMPOS.kmz` | 26.385 | 67.992 |
| Cantagalo | CANTAGALO | `BASE CANTAGALO.kmz` | 16.239 | 24.061 |
| Itaperuna | ITAPERUNA | `BASE ITAPERUNA.kmz` | 14.555 | 26.432 |
| Macaé | MACAE | `BASE MACAÉ.kmz` | 21.321 | 50.933 |
| Santo Antônio de Pádua | PADUA | `BASE PÁDUA.kmz` | 17.805 | 27.195 |

**Total: 96.305 pontos · 196.613 linhas.**

### Tipos de ativo (16)

| Tipo | Key | Cor |
|---|---|---|
| Centro de Distribuição | `cd` | 🟠 `#f59e0b` |
| Chave Fusível | `chave_fusivel` | 🟠 `#f97316` |
| Chave Fusível Lâmina | `chave_fusivel_lamina` | 🟠 `#fb923c` |
| Chave Fusível Religadora | `chave_fusivel_religadora` | 🟠 `#fdba74` |
| Chave Faca | `chave_faca` | 🔴 `#ef4444` |
| Chave NA | `chave_na` | 🔴 `#dc2626` |
| Chave de Operação em Carga | `chave_op_carga` | 🔵 `#0ea5e9` |
| Chave Telecomandada (CTL) | `ctl` | 🟣 `#8b5cf6` |
| Religador | `religador` | 🟢 `#22c55e` |
| Regulador de Tensão | `regulador` | 🟢 `#14b8a6` |
| Seccionalizador | `seccionalizador` | 🟡 `#a16207` |
| Fusesaver | `fusesaver` | 🌸 `#ec4899` |
| TripSaver | `tripsaver` | 🌸 `#f472b6` |
| Saída do Alimentador | `saida_alimentador` | ⚪ `#06b6d4` |
| Torre de Linha de Transmissão | `torre_at` | ⚫ `#6b7280` |
| Ponto Elétrico | `ponto` | ⚪ `#64748b` |

Cada tipo tem **forma geométrica única** no mapa (quadrado, triângulo, losango, hexágono,
estrela, raio, pílula, anel, escudo, cruz, seta, torre, explosão…), definida em
`src/lib/shapes.ts` (`TYPE_SHAPES`) e desenhada via CSS em `globals.css` (classes `nep-shape--*`).

---

## ✨ Funcionalidades

- **Mapa interativo (Leaflet)** com tiles do OpenStreetMap, controles de zoom +/− personalizados
  e tema escuro.
- **Clustering progressivo (Supercluster):** clusters apenas na visão estadual (`maxZoom: 12`).
  Em cidades/regiões todos os pontos são exibidos individualmente; clicar num cluster voa até ele.
- **Pinos por tipo com forma e cor únicas** e tamanho dinâmico conforme o zoom
  (`pinSizeForZoom`: de 20px no zoom 10 até 64px no zoom 19).
- **Busca global** por código, nome, cidade, base ou alimentador, cruzando **todos** os tipos
  (mesmo os ocultos). Resultados clicáveis voam até o ponto e abrem o popup.
- **Filtros de tipo** (checkbox com "Todos / Nenhum") com contagem de pontos por tipo e legenda.
- **Estatísticas:** total de pontos, linhas, contagens por cidade e região.
- **Linhas de rede por base:** carregamento lazy (`lines.<slug>.json`) sob demanda, com opção
  "Exibir linhas carregadas". Linhas coloridas por base.
- **Linhas de conexão automáticas (`RouteConnectors`):** no zoom ≥ 12, conecta cada ponto ao
  vizinho mais próximo da **mesma rota (alimentador)**, usando grade espacial (O(n)); linhas finas
  vermelhas com contorno discreto. Desativado em áreas com mais de 5.000 pontos visíveis.
- **Popup do ponto:** dados completos (código, nome, cidade, região, base, alimentador, modelo,
  estado, tensão, potência e atributos extras) + ações **Google Maps**, **Gerar rota** (direção
  até o ponto) e **Copiar coordenadas**.
- **Geolocalização:** botão "Usar minha localização" define a origem das rotas; pinos de origem
  são exibidos no mapa.
- **Barra lateral recolhível:** botão `‹` recolhe e o botão `≡` (canto superior esquerdo do mapa)
  reabre; o mapa se ajusta automaticamente (`invalidateSize`).
- **Deseleção ao clicar no fundo** do mapa (o pino grande volta ao tamanho normal).
- **Header e favicon próprios** (`novo-icone.ico`) com a marca NEP.

---

## 🏗️ Arquitetura

```
src/
  app/
    layout.tsx            # shell + metadados + fonts (Inter)
    page.tsx              # página com header (ícone NEP + título)
    globals.css           # Tailwind v4 + tokens + shapes CSS + overrides Leaflet
  components/map/
    MapApp.tsx            # estado global + Leaflet (clusters, seleção, zoom, linhas, rotas)
    MapAppClient.tsx      # wrapper client com `ssr:false` (dynamic import + loading)
    Sidebar.tsx           # painel lateral (busca, stats, bases, tipos, cidades, geolocalização)
    PointPopup.tsx        # popup do ponto (dados + Google Maps / rota / copiar coords)
    RouteConnectors.tsx   # linhas de conexão entre pontos do mesmo alimentador (zoom ≥ 12)
  lib/
    data.ts               # fetchers (fetchMeta/fetchPoints/fetchLines) + decodificadores
    types.ts              # interfaces de domínio (PointInfo, LineInfo, Meta, TypeMeta…)
    shapes.ts             # TYPE_SHAPES — forma geométrica por tipo de ativo

scripts/
  convert.mjs             # conversor KMZ → JSON (adm-zip + parser KML)

public/
  novo-icone.ico          # favicon + ícone do header
  data/
    meta.json             # metadados + estatísticas (bases, tipos, contagens)
    points.all.json       # índice compacto de todos os pontos (~24 MB)
    lines.<slug>.json     # linhas por base, formato slim (3–9 MB cada)
```

### Pipeline de dados

```
BASE *.kmz  ──▶  scripts/convert.mjs  ──▶  public/data/*.json
  (KML)          (parse KML, normaliza cidades,
                 filtra coords 0,0, valida bounding-box do RJ,
                 classifica por tipo, agrupa por cidade/região)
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

> Coordenadas são armazenadas como `[lon, lat]` nos arquivos e convertidas para `[lat, lon]`
> (formato do Leaflet) no cliente (`decodePoint`/`decodeLine` em `src/lib/data.ts`).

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

### Build de produção

```bash
npm run build   # compila + type-check (Next 16 + Turbopack)
npm run lint    # ESLint
npm start       # servidor de produção local
```

### Deploy

Push em `main` → **auto-deploy na Vercel** (conectada ao repo). Sem passos manuais.
URL de produção: `https://neo-eletric-points.vercel.app`.

---

## 📥 Como importar novas bases (guia de atualização)

Novas bases KMZ entram no projeto sem tocar no código do frontend — apenas no conversor.

### 1. Adicionar o arquivo KMZ na raiz do projeto

Coloque o arquivo ao lado dos demais, ex. `BASE NOVA.kmz` na raiz do repo
(o conversor usa `process.cwd()` como diretório de busca).

### 2. Registrar a base no `scripts/convert.mjs`

Na constante `BASES`, adicione uma entrada seguindo o padrão:

```js
{ file: 'BASE NOVA.kmz', slug: 'nova', name: 'Nome da Cidade', uot: 'NOVA' },
```

- `file` — nome exato do arquivo KMZ.
- `slug` — identificador usado nos arquivos de saída (`lines.<slug>.json`). Sem acentos/espaços.
- `name` — nome de exibição da base (fallback de cidade quando o KML não informa município).
- `uot` — sigla da UOT (unidade operacional), usada como valor do campo `base` nos pontos.

### 3. (Opcional) Mapear municípios para regiões

Se os municípios da nova base não estiverem em `REGIAO_MAP`, adicione o mapeamento
`'CIDADE': 'Região'` para agrupamentos corretos por região:

```js
const REGIAO_MAP = {
  // ...
  'NOVA CIDADE': 'Noroeste Fluminense',
};
```

Municípios com nomes divergentes entre bases podem ser normalizados em `MUNI_NORMALIZE`.

### 4. (Opcional) Ajustar classificação de tipos

A classificação ocorre em `classify()` com esta prioridade:
1. Subpasta (folders) do KML — `DESC_TO_KEY`;
2. Campo `Descrição`/`Equipamento` do KML — `DESC_TO_KEY`;
3. Campo `Modelo` (formato CAMPOS) — `MODELO_TO_KEY` (fusíveis numéricos viram `chave_fusivel`);
4. Detecção de torre de LT (campo `Nome_LINHA`);
5. Fallback: `ponto`.

Novos padrões de descrição/modelo devem ser adicionados aos mapas correspondentes.

### 5. Rodar o conversor

```bash
node scripts/convert.mjs   # roda da raiz; lê *.kmz e escreve public/data/*
```

O script:
- extrai e parseia o KML de cada KMZ (via `adm-zip`);
- descarta pontos com coordenadas `0,0` ou fora do bounding box do RJ;
- gera/atualiza `meta.json`, `points.all.json` e `lines.<slug>.json` por base;
- imprime no terminal as contagens por tipo, cidade e região (confira os números).

### 6. Validar e publicar

1. `npm run build` e `npm run lint` para garantir que tudo compila.
2. Rode `npm run dev` e verifique em `http://localhost:3000`: busca, filtros, clustering,
   linhas de conexão e stats refletindo os novos dados.
3. `git add` + `git commit` + `git push origin main` → a Vercel publica automaticamente.
4. Confira em `https://neo-eletric-points.vercel.app`.

> **Importante:** os arquivos `public/data/*` são gerados e versionados no repo (não são
> baixados em runtime). Qualquer nova base precisa ser convertida e commitada.
