# Palette From Image — Mood, cartão e exportações (1.32.0)

Melhoria do nó existente, inspirada na referência (extrator online de
paleta): foto num cartão, slider **Colours**, presets **Mood**, **Values**
HEX/RGB/HSL, toque-para-copiar, **Copy list**, **Copy CSS** e
**Download PNG** do cartão. Sockets `Image → Palette` e a tira de saída
não mudaram — o Palette Remap continua lendo a paleta do mesmo jeito
(`runtime.palCores` + tira sem códigos).

## Extração

- Histograma de 4 bits/canal sobre a imagem reduzida (máx. 144 px, como
  antes — rápido e sem travar a UI).
- **cluster**: median-cut ponderado pelo Mood até 3× o número de cores,
  centroids ponderados e seleção gulosa por peso com **distância mínima
  OKLab (0.035)** entre as escolhidas — sem quase-duplicatas, com
  dominantes e acentos. Se faltar cor distinta, preenche por peso.
- **exact**: cores reais mais frequentes, com o mesmo filtro de
  quase-duplicatas (0.03) — e **não** preenche: pedir 8 cores de uma
  imagem de 3 tons devolve 3, sem inventar gêmeos.
- Determinístico: nenhuma aleatoriedade; empates pela ordem estável.

## Mood (peso por pixel, via HSL)

| Mood | Peso | Efeito |
|---|---|---|
| Balanced | 1 | neutro (padrão) |
| Vibrant | 0.25 + 2.4·s² | favorece saturados |
| Muted | 0.25 + 2.2·(1−s)² | favorece dessaturados |
| Dark | 0.2 + 2.6·(1−l)² | favorece sombras |
| Light | 0.2 + 2.6·l² | favorece tons pálidos |

Em imagem chapada (sem subpopulações claras/escuras) os Moods convergem
— comportamento correto: não há tons pálidos para o Light escolher.

## Cartão e conveniência

- O corpo do nó mostra o cartão: foto (toggle **Photo on the card**,
  padrão On) + tira de amostras com o valor no formato de **Values**
  (HEX padrão; padrão de Colours agora é 6, como na referência —
  projetos antigos guardam o seu `qtd` e abrem iguais).
- Tocar numa amostra copia o valor (Clipboard API com reserva via
  `textarea`+`execCommand` para o WebView do Android) e pisca a amostra.
- **Copy list** (uma cor por linha), **Copy CSS** (`--color-1…N` em
  `:root`), **Export .gpl** (antigo, mantido).
- **Download PNG (card)**: cartão de 640 px de largura — foto conforme o
  toggle + tira com os valores no formato escolhido.

Testes: `tests/palette-image.test.mjs` (37 checks), além do
`tests/palette-lut.test.mjs` (60) cobrindo o caminho antigo.
