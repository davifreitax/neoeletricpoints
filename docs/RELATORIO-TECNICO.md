# Relatório técnico — IEM · Indica Electric Map

Versão 2.0 · dezembro de 2026

## 1. Resumo

O IEM substitui o antigo NEO ELETRIC POINTS (NEP). A versão 2.0 mantém o conceito, um mapa dos
ativos elétricos montado a partir das bases KMZ, e reconstrói a interface, a simbologia, o desempenho
do mapa e a hospedagem. Também acrescenta um assistente conversacional.

| Antes (NEP) | Agora (IEM 2.0) |
|---|---|
| Tema escuro genérico, formas geométricas sem significado | Identidade azul e branco da INDICA, símbolos técnicos por tipo de equipamento |
| Cada ativo era um elemento HTML (lento com milhares de pontos) | Ativos desenhados em canvas, com clique e rótulo calculados por grade espacial |
| Popup do Leaflet | Cartão do ativo (painel lateral no computador, painel inferior no celular) |
| Busca simples | Busca com ranqueamento, teclado, coordenadas e atalho `/` |
| Rota com origem fictícia quando o GPS falhava | Rota sempre a partir do GPS real, com o Google Maps como fallback |
| Mapa de fundo OpenStreetMap padrão | Mapas vetoriais detalhados (OpenFreeMap) e satélite com ruas |
| Sem assistente | Assistente em português com motor local e IA opcional |
| Hospedagem só na Vercel | Exportação estática para cPanel/HostGator e GitHub Pages |

## 2. Arquitetura

```
Navegador
 ├─ Next.js 16 (exportação estática) + React 19
 ├─ Leaflet ─┬─ MapLibre GL (mapa vetorial OpenFreeMap)
 │           ├─ Supercluster (agrupamentos, zoom < 12)
 │           └─ PointsCanvas (ativos, zoom ≥ 12)
 ├─ Motor do assistente (lib/assistant.ts)
 └─ Dados estáticos: /data/meta.json, points.all.json, lines.<base>.json

Servidor (cPanel)
 ├─ Arquivos estáticos + .htaccess (HTTPS, gzip, cache)
 └─ api/chat.php (opcional) ── Claude / ChatGPT / Gemini
```

Não há banco de dados nem servidor Node.js. Toda a consulta acontece no navegador, sobre os
~96 mil ativos carregados uma vez e mantidos em cache.

## 3. Pipeline de dados

`scripts/convert.mjs` lê cada KMZ, extrai o KML, normaliza municípios, descarta coordenadas `0,0`
ou fora do Rio de Janeiro, classifica o tipo do ativo e grava:

- `meta.json`: bases, tipos, contagens por tipo, cidade e região;
- `points.all.json`: formato compacto `{ c: [lon, lat], p: [campos], a: {atributos} }`, cerca de
  24 MB, que caem para cerca de 4 MB com gzip;
- `lines.<base>.json`: trechos de rede por base, carregados só quando o usuário pede.

No carregamento, cada ativo recebe um índice único e um texto de busca normalizado (minúsculo,
sem acentos), o que permite buscar em ~96 mil registros em cerca de 20 ms.

## 4. Desempenho do mapa

- **Visão estadual (zoom < 12):** Supercluster agrupa os ativos visíveis, já filtrados.
- **Visão detalhada (zoom ≥ 12):** uma camada canvas própria (`PointsCanvas.tsx`) desenha os
  ativos com imagens pré-renderizadas em alta resolução (uma por tipo, mais a versão selecionada).
  - Ordem de desenho: proteção e manobra ficam por cima de transformadores e postes.
  - Clique e rótulo ao passar o mouse usam uma grade de 40 px, sem varrer todos os pontos.
  - O canvas fica num painel próprio (z-index 450): acima da rede, abaixo dos marcadores.
- No celular, ao abrir um ativo, o mapa desloca o alvo para o terço superior, para que o cartão
  inferior não o cubra.

## 5. Simbologia

Os 16 símbolos são SVG gerados por código (`src/lib/assets.ts`): forma externa por família, glifo
técnico em branco e cor por tipo. O mesmo desenho alimenta o mapa (sprites para o canvas), a
legenda, os resultados de busca, o cartão do ativo e o assistente. Assim, a identidade de um tipo
muda num único lugar.

## 6. Mapas de fundo

O MapLibre GL roda dentro do Leaflet através de `@maplibre/maplibre-gl-leaflet` e só é carregado
quando um mapa vetorial é usado.

- **Rótulos em português:** o estilo original prefere nomes em inglês (`name_en`). Antes de
  desenhar, `lib/basemaps.ts` troca essas referências por `name:pt`, caindo para o nome local.
- **Satélite com ruas:** é montado a partir do estilo Liberty. Mantém só as camadas de vias,
  nomes, limites e pontos de interesse, coloca a imagem da Esri por baixo e reforça o contraste
  dos rótulos (texto branco com contorno escuro).
- **Reserva automática:** se o estilo não carregar em 20 s, o IEM troca para o OpenStreetMap
  padrão e avisa o usuário.
- O mapa escolhido fica salvo no navegador.

## 7. Assistente IEM

### Motor local (`src/lib/assistant.ts`)

Interpreta a pergunta em português, sem custo e sem rede:

| Intenção | Exemplo | Resultado |
|---|---|---|
| Código de ativo | `MC22914`, `como chego no CG2165` | Abre o ativo, resume dados e distância |
| Mais próximo | `religador mais próximo de mim` | 5 mais próximos com distância e rota |
| Contagem | `quantos transformadores há em Pádua?` | Total e distribuição por tipo ou cidade |
| Alimentador | `resumo do alimentador VAS02` | Ativos por tipo, cidades e filtro no mapa |
| Conceito | `o que é uma chave NA?` | Explicação e total cadastrado |
| Coordenada | `-21.53, -42.18` | Leva o mapa ao ponto e lista ativos próximos |
| Busca livre | qualquer texto | Resultados clicáveis |

Sinônimos usados no campo (trafo, telecomandada, poste, faca…) e apelidos de cidades (Pádua,
Campos, SFI…) são reconhecidos.

### IA opcional (`public/api/chat.php`)

O navegador envia a pergunta e os **fatos já calculados** pelo motor local. A IA apenas redige a
resposta e é instruída a não inventar números nem códigos. Se a IA falhar, o usuário vê a resposta
local.

Segurança da ponte:

- a chave fica só em `api/config.php`, fora do Git e bloqueada por `.htaccess`;
- só aceita chamadas do próprio domínio;
- limita as perguntas por minuto por IP;
- limita o tamanho da entrada.

## 8. Uso sem internet

Pensado para equipes em áreas de sombra, sem dados móveis.

| Camada | Como funciona |
|---|---|
| App | `sw.js` (gerado no build por `scripts/build-sw.mjs`) guarda HTML, JavaScript, CSS, fontes e ícones. As páginas tentam a rede por 3,5 s e, sem sinal, abrem a cópia salva |
| Dados | `meta.json`, `points.all.json` e a rede da base ficam no cache `iem-dados`. Com internet, sempre vem a versão nova |
| Mapa | Protocolo próprio do MapLibre (`iem://`): cada tile, fonte e sprite é procurado primeiro no aparelho (Cache API) e só depois na rede. Tiles vistos navegando vão para um cache de passagem limitado a 4.000 itens |
| Pacote por base | **Uso sem internet → Baixar** salva estilos, TileJSON, fontes, sprites e tiles do zoom 8 ao 14. Até o zoom 12 vai a área inteira; nos zooms 13 e 14, só os blocos com ativos e vizinhos, o que reduz o download pela metade ou mais |
| Versão dos tiles | Tiles são guardados sem a versão do OpenFreeMap na chave, então uma atualização semanal do servidor não invalida o que já foi baixado |
| GPS | `watchPosition` com alta precisão usa o GPS do aparelho, que não depende de internet. O modo seguir recentraliza o mapa a cada posição e pausa ao arrastar |
| Direção | Distância e rumo (ex.: "621 m a nordeste, 46°") calculados no aparelho |

Tamanho estimado do mapa offline por base: Campos ~90 MB, Macaé ~80 MB, Itaperuna ~59 MB, Cantagalo
~56 MB e Pádua ~52 MB, mais ~28 MB de dados compartilhados.

O app pede ao navegador armazenamento persistente. No iPhone, instalar na Tela de Início evita que o
sistema apague os dados.

Limitações offline:

- a imagem de satélite e a IA do assistente precisam de internet; o assistente local funciona;
- o Google Maps só traça rota offline se a área também estiver baixada no próprio app dele.

## 9. Hospedagem

| Destino | Como |
|---|---|
| cPanel / HostGator | `npm run build && npm run package:cpanel` gera `dist/iem-cpanel.zip`. O guia está em [DEPLOY-CPANEL.md](../DEPLOY-CPANEL.md) |
| GitHub Pages | `NEXT_PUBLIC_BASE_PATH=/indica-electric-maps npm run build`, publicado na branch `gh-pages`. O assistente com IA não funciona aqui, porque o Pages não roda PHP |

O `.htaccess` força HTTPS (o GPS do navegador exige) e ativa compressão gzip e cache.

## 10. Testes realizados

| Teste | Resultado |
|---|---|
| `npm run build` (TypeScript + exportação estática) | Sem erros |
| `npm run lint` | Sem erros |
| `npm run test:assistant`: 15 perguntas reais contra as 96.305 bases | Todas respondidas, de 0 a 13 ms cada |
| Navegador automatizado no computador (1440×900): busca, cartão, filtros, assistente, localização | Aprovado |
| Navegador automatizado no celular (390×844): gaveta de filtros, cartão inferior, assistente | Aprovado |
| Alinhamento do mapa vetorial com os ativos (linhas de referência sobre o religador PD50093) | Alinhado |
| Troca automática para o mapa de reserva com o OpenFreeMap fora do ar | Aprovado |
| `api/chat.php`: sem chave, origem não autorizada, falha do provedor | Respostas corretas (503, 403, 502 com fallback) |
| Offline de ponta a ponta no celular (390×844): baixar Pádua (1.159 tiles), cortar a rede e recarregar | App abriu, mapa vetorial do cache, busca, cartão, GPS e direção funcionando; zero requisições ao servidor de mapa |

As telas em [prints/](prints/) foram capturadas num ambiente sem acesso aos servidores de mapa.
Por isso o fundo aparece liso; no site publicado, o mapa detalhado aparece por baixo dos ativos.

## 11. Limitações e próximos passos

- O nível de detalhe do mapa depende do OpenStreetMap. Ruas e bairros da região estão bem
  mapeados; comércios são menos completos que no Google Maps.
- As imagens de satélite da Esri pedem conta ArcGIS para uso comercial em produção.
- O OpenFreeMap não garante disponibilidade. A reserva automática cobre quedas pontuais; para
  independência total, o OpenFreeMap pode ser hospedado pela própria empresa.
- Próximos passos sugeridos:
  - atualização das bases por upload no próprio site;
  - histórico de manutenções por ativo;
  - sincronizar automaticamente os pacotes offline quando houver Wi-Fi.
