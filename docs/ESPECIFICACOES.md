# Especificações — IEM · Indica Electric Map

Versão 2.0 · dezembro de 2026

## 1. Objetivo

Dar às equipes de campo e de operação da INDICA uma forma rápida de **encontrar qualquer ativo da
rede elétrica de distribuição**, entender o que é, ver seus dados e **chegar até ele**, a partir das
bases KMZ fornecidas pela concessionária.

## 2. Público

- Eletricistas e encarregados em campo, quase sempre no celular.
- Supervisão e planejamento, no computador, cruzando dados por base, cidade e alimentador.

## 3. Requisitos funcionais

| Código | Requisito | Situação |
|---|---|---|
| RF01 | Mapa interativo com zoom, arrasto, escala e tela cheia | Atendido |
| RF02 | Agrupar ativos na visão estadual e mostrar cada ativo individualmente a partir do zoom 12 | Atendido |
| RF03 | Cada tipo de ativo com cor e símbolo próprios, distinguíveis antes do clique | Atendido |
| RF04 | Busca global por código, nome, alimentador, cidade e base, com navegação pelo teclado | Atendido |
| RF05 | Busca por coordenadas (`-21.54, -42.18`, com ponto ou vírgula decimal) | Atendido |
| RF06 | Ao escolher um resultado, o mapa voa até o ativo e abre seus dados | Atendido |
| RF07 | Filtros por tipo (individual e por família), base operacional, cidade e alimentador | Atendido |
| RF08 | Contagem de ativos por tipo, atualizada conforme os demais filtros | Atendido |
| RF09 | Cartão do ativo com dados principais, atributos completos e coordenadas para copiar | Atendido |
| RF10 | **Gerar rota** do GPS do aparelho até o ativo, abrindo o Google Maps | Atendido |
| RF11 | Mostrar a localização do usuário e a distância até o ativo | Atendido |
| RF12 | Abrir o dispositivo de proteção de um ativo com um clique | Atendido |
| RF13 | Linhas da rede de distribuição por base, carregadas sob demanda | Atendido |
| RF14 | Ligação visual entre ativos do mesmo alimentador no zoom detalhado | Atendido |
| RF15 | Mapas de fundo gratuitos e detalhados: ruas, bairros, comércios, edificações e satélite | Atendido |
| RF16 | Assistente conversacional em português sobre os dados do mapa | Atendido |
| RF17 | Assistente com IA generativa opcional, sem expor a chave no navegador | Atendido |
| RF18 | Interface responsiva (celular e computador) e instalável como app (PWA) | Atendido |
| RF19 | Abrir e usar o app sem conexão (áreas de sombra) | Atendido |
| RF20 | Baixar, atualizar e remover o mapa offline de cada base, com progresso e tamanho | Atendido |
| RF21 | Seguir a posição do usuário pelo GPS sem internet, centralizando o mapa | Atendido |
| RF22 | Mostrar distância e direção (rumo) do usuário até o ativo, sem internet | Atendido |
| RF23 | Indicar na tela quando o app está sem conexão | Atendido |

## 4. Requisitos não funcionais

| Código | Requisito |
|---|---|
| RNF01 | Hospedagem em servidor compartilhado (cPanel/HostGator) sem Node.js no servidor |
| RNF02 | Mapa fluido com até ~20 mil ativos visíveis ao mesmo tempo |
| RNF03 | Nenhuma chave de API no código do navegador |
| RNF04 | HTTPS obrigatório (necessário para o GPS) |
| RNF05 | Contraste e foco visível de teclado; animações respeitam "reduzir movimento" |
| RNF06 | Custo zero de mapas: nenhum provedor que exija cartão de crédito ou cobrança por uso |
| RNF07 | Mapa offline de uma base entre ~50 e ~90 MB; dados dos ativos ~28 MB (compartilhados entre bases) |

## 5. Identidade visual

| Elemento | Valor |
|---|---|
| Azul Indica (marca) | `#0B3D91` |
| Azul de sinal (interação) | `#1F6FEB` |
| Tinta (texto) | `#0F1E36` |
| Papel / fundo | `#FFFFFF` / `#F3F6FA` |
| Âmbar (luz, só no logo) | `#F5B301` |
| Tipografia | IBM Plex Sans (400, 500, 600, 700), números tabulares |
| Logo | Lâmpada com mapa dobrado e pino de localização no lugar do filamento |

## 6. Simbologia dos ativos

A forma externa indica a **família**; o símbolo interno, inspirado em diagramas unifilares, indica o
**tipo**; a cor reforça o tipo.

| Família | Forma | Tipo | Cor |
|---|---|---|---|
| Transformação | Hexágono | Centro de Distribuição | `#1D4ED8` |
| Chaves e manobra | Círculo | Chave Fusível | `#EA580C` |
| | | Chave Fusível Lâmina | `#C2410C` |
| | | Chave Fusível Religadora | `#B45309` |
| | | Chave Faca | `#DC2626` |
| | | Chave NA | `#9F1239` |
| | | Chave de Operação em Carga | `#0E7490` |
| | | Chave Telecomandada (CTL) | `#7C3AED` |
| Proteção e regulação | Quadrado | Religador | `#15803D` |
| | | Regulador de Tensão | `#0F766E` |
| | | Seccionalizador | `#4D7C0F` |
| | | Fusesaver | `#BE185D` |
| | | TripSaver | `#A21CAF` |
| Rede e estruturas | Losango | Saída do Alimentador | `#0B3D91` |
| | | Torre de Linha de Transmissão | `#475569` |
| | | Ponto Elétrico | `#64748B` |

![Símbolos dos ativos](prints/10-simbolos-dos-ativos.png)

## 7. Mapas de fundo

| Mapa | Fonte | Custo |
|---|---|---|
| Detalhado (padrão) | OpenFreeMap, estilo Liberty (vetorial, dados OpenStreetMap) | Gratuito, sem chave e sem limite |
| Satélite com ruas | Imagens Esri World Imagery + ruas e rótulos do OpenFreeMap | Gratuito (ver termos da Esri) |
| Claro | OpenFreeMap, estilo Positron | Gratuito, sem chave e sem limite |
| Satélite | Esri World Imagery | Gratuito (ver termos da Esri) |
| Reserva automática | OpenStreetMap padrão | Gratuito |

## 8. Bases de dados

| Base | Ativos | Trechos de rede |
|---|---|---|
| Campos dos Goytacazes | 26.385 | 67.992 |
| Cantagalo | 16.239 | 24.061 |
| Itaperuna | 14.555 | 26.432 |
| Macaé | 21.321 | 50.933 |
| Santo Antônio de Pádua | 17.805 | 27.195 |
| **Total** | **96.305** | **196.613** |
