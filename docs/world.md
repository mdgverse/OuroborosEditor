# World — nó multi-efeito do vídeo Eye Candy (1.22.0)

## Análise do vídeo de referência

- **Material**: “This Is The ONLY Photoshop Plugin You Need!” —
  GRIFFINGFX, YouTube (`-H_8CcIdYdw`), 7:27, publicado em 2025-12-03.
- **Acesso**: nesta sessão não foi possível baixar o arquivo de vídeo
  (a rede do ambiente não alcança YouTube/TurboScribe para download).
  A análise foi feita sobre os **metadados públicos e a transcrição
  completa** da página do vídeo, com os capítulos e tempos oficiais.
  O usuário confirmou o escopo: reproduzir **todos** os efeitos
  demonstrados, num nó só chamado **World**.
- **Técnica identificada** (plugin Eye Candy, Exposure Software, sobre
  camadas rasterizadas — a forma vem do alfa/seleção da camada):
  1. **Extrude (0:33)** — a camada vira objeto 3D: profundidade da
     extrusão, direção, *taper* (a extrusão converge ao centro quando a
     profundidade é 0), intensidade de sombra e de brilho e direção da
     luz controlam as paredes laterais; a face frontal é a camada.
  2. **Chrome (2:24)** — bevel “inflado” de metal líquido: perfil de
     bevel (outside bevel/liquid), **mapa de reflexão** (o que reflete
     na superfície — ex.: céu com nuvens), intensidade/blur interno,
     arredondamento dos cantos e largura do bevel.
  3. **Flame (4:12)** — chamas procedurais nascem da camada e interagem
     com ela (atrás ou sobre, via máscara de seleção), direção para
     cima, **cor da chama** configurável (preset “blue flame” salvo).
  4. **Drip (5:13)** — a camada derrete: gotas/pingos escorrem da
     borda inferior da forma.

## Implementação no Ouroboros (sem engine paralela)

Nó `worldEffect` (“World”, categoria Style, sockets Image + Mask
opcional), processado em canvas 2D como os demais nós CPU do editor
(Web e APK no mesmo caminho), com o seletor **Effect** trocando o modo
e a visibilidade contextual dos parâmetros (mesmo padrão do Glow).

- **Forma**: máscara derivada do alfa da fonte (ou por luminância com
  Threshold), suavizada (Shape Softness). Texto e camadas com
  transparência funcionam como no plugin; fotos opacas usam o modo
  Luminance.
- **Extrude**: cópias sombreadas da própria camada empilhadas ao longo
  da direção (≤72 passos), com Taper convergindo escala/deslocamento ao
  centro; Shadow Intensity escurece as paredes com a profundidade e
  Brightness clareia perto da face.
- **Chrome**: campo de altura = forma borrada (Bevel Width), normais
  por gradiente e cor por **mapa de reflexão procedural** (Sky &
  Clouds, Sunset, Studio, Liquid Mono) + especular (Shine) e
  Corner Roundness aumentando a suavização do campo.
- **Flame**: campo procedural (ruído fbm determinístico por Seed) que
  sobe do contorno superior da forma (direções Up/Down/Left/Right),
  altura/turbulência controláveis, rampas de cor Natural/Blue/Green/
  Violet e Placement sobre/atrás da camada.

### Flame aprimorado (1.25.0)

Referências: três Shorts de fogo sobre texto no Photoshop ("Dynamic
Fire Text Effect", "Flame effect in photoshop", "The Fastest Way To
Make Incredible Flame Effect") — só metadados/títulos foram acessíveis
(Shorts sem transcrição nesta rota; download bloqueado, sem contornar
proteções). O denominador comum — labaredas subindo das bordas do
texto, núcleo claro de alta luminosidade, pontas irregulares e
turbulentas — orientou os controles novos, todos reais no campo
`worldChamaIntens` e **neutros nos padrões**:

- **Forma**: Flame Width (frequência lateral das labaredas, sem mexer
  na altura), Flame Density (portão sobre o ruído: chamas separadas),
  Flame Spread (contorno emprestado às colunas vizinhas — o fogo vaza
  para as laterais), Flame Variation (variância das alturas) e Edge
  Distortion (pontas irregulares via fbm de alta frequência).
- **Movimento**: Animation Speed e Oscillation leem o tempo da
  **timeline do editor** (`TL.frame`) — a amostragem avança no domínio
  do ruído (o campo sobe e balança; não é textura deslizando), com
  opt-in de reavaliação por frame em `tlApplyFrame` (mesmo precedente
  do ASCII). Play, scrub e export de vídeo veem o mesmo movimento;
  Speed 0 = chama estática de sempre.
- **Intensidade/cor**: Intensity (alfa), Brightness (cor), Contrast,
  Core Intensity (reforço cúbico do núcleo), Color Gradient (expoente
  da rampa) e Glow (halo com o blur já existente no editor, composto
  sob a chama — não é exposição global).
- **Detalhe**: Detail muda as oitavas do fbm (2–4; 50 = as 3 originais).

Limitação: a animação é dirigida pela timeline (não há relógio de
parede independente), seguindo a convenção dos demais efeitos
animados do editor; partículas/fagulhas individuais não foram
adicionadas — o fogo é um campo contínuo.
- **Drip**: contorno inferior por coluna + gotas determinísticas
  (comprimento/largura/densidade) pintadas com a cor da fonte na borda.

Núcleo puro (`worldMascara`, `worldChromeCor`, `worldFbm`,
`worldContornos`, `worldGeraGotas`, `worldChama`) testável sem DOM em
`tests/world.test.mjs`. Saída composta como nos demais efeitos:
máscara opcional (Mask Influence) e Mix com a fonte.

### Chrome aprimorado (1.24.0, completado na 1.26.0)

Referência adicional: "How To Make Black Chrome Text In Photoshop!"
(transcrição obtida da página do vídeo; o arquivo não foi baixado) —
bevel suave com **curva de contorno** moldando as bandas do reflexo,
gradiente preto→branco como ambiente, realce nas bordas e brilho por
cima.

Na 1.24 entrou um subconjunto com nomes próprios; a pedido do usuário,
a 1.26.0 entrega a lista completa, organizada em **grupos recolhíveis**
(o mesmo `SEC` do PCB), cada controle com função própria no cálculo de
`worldChromeCor`/no pipeline do bevel e **neutro no padrão** (projetos
antigos renderizam idêntico). Verificação individual de cada controle
em `tests/world-chrome.test.mjs`.

Organização (1.26.1): os cinco grupos seguem o padrão do nó **Sorted**
— `SEC` com dica, **recolhidos por padrão**, estado de expansão
persistido pelo `buildSection` compartilhado, na ordem Reflection,
Metallic, Surface, Color, Bevel. A troca de efeito é contextual de
verdade: corrigida a causa raiz de os controles não aparecerem — o
handler de `change` dos selects não chamava `worldAplicaVis` (só a
montagem do nó e o refresh programático chamavam); agora chama, como
já fazia para o Glow. Grupos sem controles visíveis somem nos outros
efeitos, e os valores de cada efeito ficam preservados nos params ao
alternar (`tests/world-org.test.mjs`).

- **Bevel**: Bevel Enabled (desliga = topo plano, borda dura), Bevel
  Amount (largura do campo — a chave `bevel` de sempre), Bevel Depth
  (força das normais), Bevel Segments (quantiza o chanfro em degraus;
  16 = contínuo), Bevel Profile (curva côncavo↔convexo do perfil),
  Bevel Smoothness (suaviza depois do perfil), Bevel Direction (gira a
  luz do chanfro) e Corner Roundness (o de sempre, raio dos cantos).
- **Reflection**: Reflection Map (ambientes procedurais), Reflection
  Intensity, Reflection Contrast (bandas como a curva de contorno),
  Reflection Blur (média das bandas vizinhas do ambiente) e Reflection
  Distortion (deforma só a consulta ao ambiente, não a forma).
- **Metallic**: Metallic Intensity (0 = cor da fonte sem metal;
  100 = chrome pleno), Metallic Tint (reflexo tingido pela fonte),
  Roughness (borra o campo e espalha o especular), Glossiness (foco do
  especular — a chave `cHighlight`) e Specular (intensidade do
  especular — a chave `shine`, renomeada na etiqueta).
- **Surface**: Surface Distortion (fbm de baixa frequência nas
  normais), Wave (ondulação senoidal), Noise (granulado fino) e Detail
  (oitavas do ruído, 1–5; 50 = as 3 originais).
- **Color**: Base Color (tingue o corpo sombreado do metal; preto =
  sem efeito), Tint (multiplica o reflexo todo; realce continua
  branco), Exposure (Liquid Mono + exposição negativa = black chrome
  do vídeo) e Highlight (intensidade das áreas mais luminosas).

## Desempenho

- Campos de Chrome/Flame calculados em grade de até 1024 px e
  ampliados; Extrude/Drip desenham vetorialmente na resolução da fonte.
- A análise da forma fica em cache no nó (`runtime.worldAna`), com
  chave de dimensões + parâmetros de forma + conteúdo quantizado —
  mexer em cor/intensidade não recalcula a máscara.
- Sem dependências novas; buffers via `fx7NewCanvas`/`cpuRes` de sempre.

## Limitações (diferenças honestas para o plugin)

- O Extrude é 2.5D por empilhamento (como o resultado visual do
  plugin), sem malha 3D real nem oclusão entre objetos.
- O Chrome usa mapas de reflexão procedurais por gradiente (4
  ambientes), não arquivos HDR/fotos de ambiente.
- A chama é um campo 2D determinístico, não uma simulação de fluidos;
  em vídeo ela é estável por seed, mas não “queima” com física.
- Sem acesso ao download do vídeo nesta sessão, a fidelidade foi
  guiada pela transcrição/capítulos oficiais, não por medição de
  frames pixel a pixel.

## Flame v3 — fim das faixas verticais (1.35.0)

O campo v2 renderizava colunas retas e uniformes por três causas:
(1) ruído de valor amostrado numa grade alinhada à coluna e esticada na
vertical — as isolinhas alongavam junto; (2) nenhuma deformação lateral
crescente com a altura (o único balanço era um seno global igual para
todas as colunas); (3) envelope por coluna suave, sem quebra da massa
em línguas — cada coluna nascia e morria junta, como uma faixa.

O v3 (`worldChamaIntens`) corrige mantendo todos os parâmetros e
significados: **warp de domínio** (sway de baixa frequência que cresce
com `hf^1.3`, inclinação por região e wobble fino — línguas entortam e
ondulam rumo à ponta), **ruído anisotrópico amostrado no domínio
deformado** (frequência ao longo da chama menor que através dela) e
**limiar crescente com a altura** (`0.14 + 0.74·hf^1.25`): perto das
pontas só os picos do ruído sobrevivem — línguas separadas, vãos,
pontas afiladas, núcleos mais intensos na base. Turbulence regula warp
e quebra; Width a largura das línguas; Density/Var/Edge/Speed/Osc/
Detail/Contrast/Core/Glow/Gradient seguem como estavam. Medido nos
testes: fração acesa 0.78→0.20→0.00 (base→meio→ponta), ≥3 línguas
separadas a 55 de altura, centroide vagueando (dp≈30px), esquerda≠direita.
