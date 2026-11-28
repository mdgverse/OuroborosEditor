# Reprint (1.27.0)

Nó novo **Reprint** (`reprintEffect`, categoria Style, entrada Image):
a simulação "imprimir e depois escanear" — a imagem é separada em
quatro tintas sobre papel, passa pela tela da impressão, pelo erro de
registro das chapas, pelo espalhamento da tinta no papel e é lida de
volta por um scanner. Saída gerada da imagem conectada, pixel a pixel
(`reprintRender`, núcleo puro determinístico por Seed).

## Análise das referências — o que foi e o que não foi acessível

Os oito posts são do **MixedMedia**, plugin de Photoshop em
desenvolvimento por Jorge Lopez (@a2can3):

- **Acessível e analisado**: metadados e legendas dos 8 posts via API
  pública de syndication do X (durações de 40–61 s, textos abaixo) e
  **um frame** do vídeo 8 (2124939900655112528) republicado pelo
  Creators Toolbox, ampliado e lido em detalhe — é dele que saem os
  nomes e valores abaixo.
- **Não acessível neste ambiente**: o download dos vídeos. A rede do
  sandbox bloqueia `video.twimg.com` (as URLs diretas dos MP4 foram
  obtidas, mas o download é recusado), o ssstwitter carrega mas o
  formulário de download não é utilizável por aqui, e não há FFmpeg no
  ambiente. **Nenhum frame além do citado foi extraído ou assistido**;
  as legendas e a análise textual do Creators Toolbox (que descreve
  outras vistas do painel) complementam o quadro.

Legendas dos posts: "The idea is 'print' then 'scan'", "Ink bleed",
"best part is you can export as a smart object and keep all the layers
editable", "Fully synthetic" (post citado), "Literally/Probably the
best mixed media tool ever to exist (for photoshop)", "More of it",
"Crazy how cool this is", "I'm being serious".

## Parâmetros lidos no frame (implementados com esses nomes/valores)

- **Inks**: Ink 1 (ciano), Ink 2 (magenta), Ink 3 (amarelo), Ink 4
  (preto), cada uma com cor e **100%** → `ink1..ink4` + `ink1Amt..ink4Amt`.
- **Separation: Tone Split** → `separation` (padrão `tone`).
- **Density 100%**, **Tone Compensation 60%**, **Ink Limit 90%**.
- **Screen: Grain | Dots**, **Grain Clumping 50**.
- **Registration**: **Misregistration 0.55**, **Rotation 0.06**,
  **Stretch 0.12**, **Lead Margin** (ligado).
- **Ink On Paper**: **Ink Spread 16**.

## Aproximações (não legível / decisão de integração)

- As unidades físicas do original (mm, µm, °) viraram escalas
  relativas ao tamanho da imagem (`min(W,H)/240`), para preview e
  export concordarem em qualquer resolução.
- `Separation` ganhou os modos Luminance e RGB Channels e a tela Dots
  ganhou Dot Size: o frame só confirma "Tone Split" e o par
  Grain/Dots sem mostrar os demais itens dos menus.
- Lead Margin é interpretado como a faixa de papel sem impressão na
  borda de entrada da folha.
- O estágio **Scan** (Scanner Blur, Uneven Light) e Paper Color/Paper
  Grain vêm da ideia declarada "print then scan" e da seção Ink On
  Paper; valores são desta implementação.
- O plugin original tem outras abas (recorte/papel rasgado, segundo o
  Creators Toolbox) — são outra ferramenta e ficaram fora do Reprint.
- No original, "export as smart object" mantém camadas editáveis; aqui
  o equivalente é o nó não-destrutivo no grafo (parâmetros editáveis,
  projeto salva/restaura tudo).

## Pipeline

Separação (Tone Split = CMYK) → compensação tonal (gama) → Density →
limite total de tinta → Ink Spread (dilatação da cobertura = bleed) →
tela Grain (ruído agrupado por Grain Clumping) ou Dots (halftone com
ângulo por tinta) → registro por canal (deslocamento, rotação e
stretch ínfimos, amostragem bilinear para existir sub-pixel) →
overprint subtrativo das cores de tinta sobre o Paper Color → fibra
do papel → luz desigual e blur do scanner → Mix com a fonte. Alfa da
fonte preservado.

Verificação individual de cada controle executando o render:
`tests/reprint.test.mjs` (53 verificações, no CI).
