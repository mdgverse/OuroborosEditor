# LINEweight · lógica Stripeform (1.37.0)

## De onde veio

Vídeo de referência (Google Drive, 55 s, 720×1280): mostra o **Stripeform**
(«BUILD 9 · CONTEXT ANIMATION»), uma ferramenta de browser feita por IA a
partir de um prompt, e o trabalho manual equivalente no Illustrator
(campo de linhas horizontais + palavra «RUN» em negrito). A ideia
central, **legível no prompt filmado**:

> «Generate a continuous field of parallel stripes across the canvas.
> Wherever a stripe intersects the source silhouette, divide it into
> separate inside and outside segments.»

Texto do prompt transcrito exatamente como foi legível no frame;
a continuação estava cortada/illegível e **não** foi inventada.

## O que o nó já fazia (antes)

Cada linha do campo tinha largura variável: `base × (1−lum)^pressure ×
início/fim/swell/variação`, com deslocamento por luminância — ou seja,
o efeito antigo era contínuo, sem noção de silhueta.

## O que foi implementado

Quando algum controle novo sai do neutro, o renderer:

1. Amostra a luminância (com máscara) ao longo de cada linha.
2. Classifica cada amostra como **dentro** (`lum × máscara < limiar`)
   ou **fora** da silhueta.
3. Passa as larguras pelo núcleo puro `lwFormaSegmentos` — escalas
   separadas por lado, taper, padding, inset/outset da fronteira e
   tracejado — e emite **cada trecho contíguo como a sua própria fita**.
4. No estilo «Dots (pin matrix)», as tiras finas viram células com a
   largura local (matriz de pinos do vídeo).

### Parâmetros novos

Referência (observado na UI do Stripeform): Outside Width, Segment
padding, Dash, End cap/pointed ends, pin matrix.
Mapeados: `inWeight`, `outWeight`, `segPad`, `dash`/`gap`,
`thinStyle` (Lines / Dots).

Integração (adicionados, não estavam legíveis na referência):
`silhouette` (limiar — o nó recebe imagem, não SVG), `taper`
(controle explícito do afunilamento das pontas), `outset`
(inset/outset da fronteira) e `bend` (curva do campo).

### Legado preservado

Com os controles novos nos padrões (neutros), o caminho de render é
**exatamente o antigo**: uma fita contínua por linha, mesmas larguras,
mesma ordem de emissão. Nada foi removido; projetos antigos carregam
sem migração (parâmetros ausentes caem nos padrões).

### Illegível / aproximado

A resolução e o ângulo do vídeo não permitem ler: Inside stripes
(fechado), Stripe field completo, Animation, valores exatos além dos
lidos (Outside Width 5.5 etc.). End cap/tipos de ponta foram
aproximados pelo taper; blend/gradient por lado não foram portados
(o nó usa uma cor só, como antes).

### Testes

`tests/lineweight.test.mjs`: executa o núcleo puro real extraído —
neutro, escalas por lado, taper, padding, outset ±, dash e combinação;
presença dos parâmetros, caminho antigo intacto e runner inalterado.
