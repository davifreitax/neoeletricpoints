<p align="center">
  <img src="public/brand/iem-logo.svg" alt="IEM — Indica Electric Map" width="420">
</p>

# IEM — Indica Electric Map

Mapa dos **ativos da rede elétrica** do Rio de Janeiro, montado a partir das bases KMZ da
INDICA Assessoria e Serviços. Encontre chaves, religadores, transformadores e torres, filtre por
tipo, base, cidade ou alimentador, e gere a rota até o local pelo Google Maps.

**Acesse:** https://davifreitax.github.io/indica-electric-maps/

![Ativos no mapa com símbolo por tipo](docs/prints/04-simbolos-no-mapa.png)

| Cartão do ativo e rota | Assistente IEM | No celular |
|---|---|---|
| ![Cartão do ativo](docs/prints/03-cartao-do-ativo.png) | ![Assistente](docs/prints/05-assistente.png) | ![Celular](docs/prints/07-celular-cartao.png) |

Documentação: [especificações](docs/ESPECIFICACOES.md) · [relatório técnico](docs/RELATORIO-TECNICO.md) ·
[deploy no cPanel](DEPLOY-CPANEL.md) · [todos os prints](docs/prints/)

> **Stack:** Next.js 16 (exportação estática) · React 19 · Leaflet · MapLibre GL · Supercluster ·
> Tailwind CSS 4 · TypeScript · PHP (somente para o assistente com IA, opcional).

---

## Funcionalidades

- **Mapa ampliável** com zoom, tela cheia e escala. Há quatro mapas de fundo, todos gratuitos e
  sem chave:
  - **Detalhado** (padrão): mapa vetorial do [OpenFreeMap](https://openfreemap.org) com nomes de
    ruas, bairros, comércios, edificações e sentido das vias, em português;
  - **Satélite com ruas**: imagem de satélite com nomes de ruas e bairros por cima;
  - **Claro**: fundo neutro que destaca os ativos;
  - **Satélite**: só a imagem.

  O mapa escolhido fica salvo no navegador. Se o OpenFreeMap não responder, o IEM troca sozinho
  para o OpenStreetMap simples.
- **Símbolo técnico por equipamento:** cada um dos 16 tipos de ativo tem cor própria, forma
  externa que indica a família e um símbolo no estilo de diagrama unifilar.

  | Forma | Família | Tipos |
  |---|---|---|
  | Hexágono | Transformação | Centro de Distribuição |
  | Círculo | Chaves e manobra | Fusível, Fusível Lâmina, Fusível Religadora, Faca, NA, Operação em Carga, CTL |
  | Quadrado | Proteção e regulação | Religador, Regulador, Seccionalizador, Fusesaver, TripSaver |
  | Losango | Rede e estruturas | Saída do Alimentador, Torre de LT, Ponto Elétrico |

- **Desempenho:** na visão estadual os ativos são agrupados. A partir do zoom 12, cada ativo é
  desenhado em uma camada *canvas*, o que mantém o mapa fluido mesmo com milhares de pontos na tela.
- **Barra lateral de busca e filtros:** busca por código, alimentador, cidade ou base, navegável
  pelo teclado (atalho `/`). Filtros por tipo e família, base operacional, cidade e alimentador,
  com contagens que se atualizam a cada filtro.
- **Coordenadas:** digite `-21.54, -42.18` na busca (ou no assistente) para ir direto ao local.
- **Cartão do ativo:** dados principais (alimentador, clientes, potência, dispositivo de proteção
  clicável), **Mais detalhes** com todos os atributos e coordenadas para copiar.
- **Gerar rota:** abre o Google Maps com a rota do GPS do aparelho até o ativo. Com a localização
  ativada, o cartão também mostra a distância até o ativo.
- **Assistente IEM (chatbot):** responde em português usando os dados do mapa. Exemplos:
  - `MC22914`: abre o ativo e resume os dados
  - `religador mais próximo de mim`
  - `quantos transformadores há em Pádua?`
  - `resumo do alimentador VAS02`
  - `o que é uma chave NA?`

  O assistente funciona **sem custo e sem chave**. Se uma chave de IA (Claude, ChatGPT ou Gemini)
  for configurada no servidor, as respostas passam a ser redigidas pela IA, sempre a partir dos
  fatos calculados no mapa.
- **Funciona sem internet:** o app fica instalado no aparelho (PWA). Em **Uso sem internet**, cada
  base pode ser baixada com o mapa da área, os ativos e a rede. Sem sinal, o IEM:
  - abre normalmente;
  - mostra o mapa salvo e todos os ativos, com busca, filtros e assistente;
  - **segue a sua posição pelo GPS**, que não depende de dados móveis;
  - mostra a distância e a direção até o ativo selecionado.
- **Responsivo:** no celular a busca vira gaveta lateral e o cartão do ativo vira painel inferior.
  Também pode ser instalado como app (PWA).

---

## Rodar localmente

Requisitos: Node.js 20+.

```bash
npm install
npm run dev          # http://localhost:3000
```

```bash
npm run build        # gera a pasta out/ (site estático)
npm run lint
npm run test:assistant     # testa o motor do assistente com os dados reais
```

---

## GitHub Pages

```bash
NEXT_PUBLIC_BASE_PATH=/indica-electric-maps npm run build
```

O conteúdo de `out/` vai para a branch `gh-pages`, com um arquivo `.nojekyll` na raiz. No GitHub
Pages o assistente responde só com os dados do mapa, porque o Pages não roda PHP.

## Deploy no cPanel (HostGator)

Guia completo em **[DEPLOY-CPANEL.md](DEPLOY-CPANEL.md)**. Resumo:

```bash
npm run build
npm run package:cpanel     # cria dist/iem-cpanel.zip
```

1. No cPanel, abra o **Gerenciador de Arquivos** e entre em `public_html` (ou na pasta do subdomínio).
2. Envie o `iem-cpanel.zip` e use **Extrair**.
3. Ative o SSL gratuito (**SSL/TLS Status → Run AutoSSL**). O GPS do navegador só funciona com HTTPS.
4. (Opcional) Para ligar a IA: copie `api/config.example.php` para `api/config.php` e cole a chave.

> O IEM deve ficar na **raiz** de um domínio ou subdomínio (ex.: `mapa.seudominio.com.br`).

---

## Arquitetura

```
src/
  app/                    layout, página e estilos (tokens azul/branco, IBM Plex Sans)
  components/
    map/
      MapApp.tsx          estado global, filtros, cabeçalho e composição do mapa
      PointsCanvas.tsx    camada canvas dos ativos (desenho, clique e rótulo ao passar o mouse)
      MapLayers.tsx       agrupamentos, rede, minha localização, voo/zoom
      MapControls.tsx     zoom, localização, tela cheia, tipo de mapa
      BasemapLayer.tsx    mapa de fundo (vetorial via MapLibre ou raster)
      OfflinePanel.tsx    download das bases para uso sem internet
      Sidebar.tsx         busca e filtros
      AssetCard.tsx       cartão do ativo (rota, Google Maps, copiar coordenadas)
      RouteConnectors.tsx ligação entre ativos do mesmo alimentador (zoom ≥ 12)
    assistant/
      Assistant.tsx       interface do chatbot
  lib/
    assets.ts             identidade de cada tipo: cor, família e símbolo SVG
    assistant.ts          motor do assistente (intenções, contagens, proximidade)
    attrs.ts              nomes amigáveis dos campos do KMZ
    basemaps.ts           mapas de fundo, tradução dos rótulos e estilo satélite com ruas
    offline.ts            protocolo de mapa com cache, pacotes por base e armazenamento
    search.ts · geo.ts · text.ts · data.ts · types.ts

public/
  brand/                  logo, ícones e favicon
  data/                   meta.json, points.all.json, lines.<base>.json
  api/chat.php            ponte com o provedor de IA (opcional)
  .htaccess               HTTPS, compressão e cache no Apache

docs/
  ESPECIFICACOES.md       requisitos, identidade visual e simbologia
  RELATORIO-TECNICO.md    arquitetura, decisões, testes e limitações
  prints/                 telas da aplicação

scripts/
  build-sw.mjs            gera o service worker (sw.js) após o build
  sw.template.js          service worker: app e dados disponíveis offline
  convert.mjs             conversor KMZ → JSON
  package-cpanel.mjs      gera o zip de deploy
```

### Bases importadas

| Base | Arquivo | Ativos | Trechos de rede |
|---|---|---|---|
| Campos dos Goytacazes | `BASE CAMPOS.kmz` | 26.385 | 67.992 |
| Cantagalo | `BASE CANTAGALO.kmz` | 16.239 | 24.061 |
| Itaperuna | `BASE ITAPERUNA.kmz` | 14.555 | 26.432 |
| Macaé | `BASE MACAÉ.kmz` | 21.321 | 50.933 |
| Santo Antônio de Pádua | `BASE PÁDUA.kmz` | 17.805 | 27.195 |

**Total: 96.305 ativos e 196.613 trechos de rede.**

---

## Como importar novas bases

1. Coloque o `BASE NOVA.kmz` na raiz do projeto.
2. Registre a base em `BASES` no `scripts/convert.mjs`:
   ```js
   { file: 'BASE NOVA.kmz', slug: 'nova', name: 'Nome da Cidade', uot: 'NOVA' },
   ```
3. Se houver municípios novos, mapeie-os em `REGIAO_MAP` (e normalize nomes em `MUNI_NORMALIZE`).
4. Novas descrições de equipamento entram em `DESC_TO_KEY` / `MODELO_TO_KEY`.
5. Rode `npm run convert`, confira as contagens impressas e depois `npm run build`.
6. Se a base tiver um nome curto novo, acrescente-o em `BASE_NAMES` (`src/lib/attrs.ts`) e uma cor
   em `BASE_COLORS` (`src/components/map/Sidebar.tsx`).
7. Gere o pacote (`npm run package:cpanel`) e envie ao servidor.
