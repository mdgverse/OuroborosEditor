# Band Machine — aprimoramento (1.28.0)

O modo **Band** do nó Machine é a versão do editor para o **Band
Machine** da Synkit (Jorge Lopez, @a2can3): "splits any image into
brightness bands and fills each one with lines, dots, dither or
triangles". Esta rodada melhora o efeito existente **sem remover
nada**: parâmetros, padrões, presets e defaults antigos intactos.

## Análise das referências — acesso real

- Os dois posts do X (2113363181611479040, "Band Machiners, expect an
  update in your inbox Saturday morning", 55 s; 2113736525636624891,
  "Out now - Check emails", 45 s) são anúncios de atualização do
  produto. Metadados e legendas foram obtidos via API pública de
  syndication do X.
- **Os vídeos não puderam ser baixados neste ambiente** (a rede do
  sandbox bloqueia `video.twimg.com`; sem FFmpeg local) — nenhum frame
  deles é alegado como visto.
- O que foi analisado visualmente: a **imagem oficial do produto**
  (slide da Synkit com o painel sobre uma foto tratada), ampliada e
  lida: bandas tonais com padrão e cor por banda, botões +/− de bandas
  e os controles abaixo. E a **página oficial do produto**
  (synkit.net/products/band-machine), que descreve o comportamento.

## Lido no painel oficial → estado no editor

| Referência | Editor (antes) | Agora |
|---|---|---|
| Spacing 6 px | — não existia | `spacing` 0–64 (pitch = size + spacing; elemento mantém o Size) |
| Size 39 px | Pattern size (`scale`) | mantido |
| Width 100% | Pattern width | mantido |
| Angle −45° | Angle 0–180 | **−180–180** (padrão 34 intacto) |
| Min width 25% | Min width 25 | mantido (já batia) |
| Smooth 1 | Softness (escala 0–100 do editor) | mantido |
| Contrast 2.40 | Mask contrast (escala do editor, shader ÷100) | mantido |
| Transparent | Transparent paper | mantido |
| Inverter (ícone) | Invert tones | mantido |
| Band Type por banda | Pattern + One per tone (`bandPat0..3`) | mantido + **Dither** nas listas |
| +/− bandas | Palette colors (`stops`) | mantido |
| Cores por banda | Color 1..5 | mantido |
| Presets | Preset | mantido |

Da página do produto:

- **Color mode** ("tick color mode to also read color, making CMYK
  looks easy") → novo `colorMode`: Brightness bands (antigo, padrão)
  ou Color bands, que selecionam a banda pelo **matiz** do pixel.
- **"lines, dots, dither and triangles"** → o padrão **Dither**
  (limiar ordenado por célula) entrou nas listas global e por banda.

## Não portado (host Photoshop, não comportamento do efeito)

- Layer/Object e "Separate Colors" (uma camada por cor), exportar
  SVG e a faixa de bandas arrastável do painel: são recursos do host
  Photoshop. No editor, o equivalente já existe por outras vias (nó
  não-destrutivo, export do projeto, `stops` + padrões por banda +
  Min width). A faixa visual não foi recriada.

## Aproximações e incertezas

- Os valores do slide (Spacing 6, Size 39, Angle −45, Contrast 2.40)
  são de uma demonstração, não defaults confirmados do produto. Por
  isso `spacing` nasce **0** (neutro: pitch = size, renderização
  idêntica à anterior) e os defaults do editor foram preservados —
  projetos salvos antes da 1.28.0 abrem com o mesmo visual. Quem
  quiser o visual do slide: Spacing 6, Pattern size ~39, Angle −45.
- Contrast/Smooth do produto usam escalas próprias (2.40, 1); o editor
  mantém as suas (115, 35 com a mesma matemática de shader).
- No Color mode, pixels acinzentados (sem matiz) caem na banda 0 —
  decisão desta implementação; o material público não detalha o
  critério.

## Legado removido

Nada. Todas as chaves antigas, ids de padrão (dither = 18, novo no
fim), presets e o caminho do shader foram preservados; as adições são
uniforms novos com neutros que reproduzem o comportamento anterior
(`tests/band-machine.test.mjs`, 50 verificações, no CI).
