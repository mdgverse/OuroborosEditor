# Collage (1.34.0) — análise do vídeo e implementação

## O vídeo (analisado de verdade)

Arquivo: `SaveClip.App_...mp4` (Google Drive), 38,9 s, 720×1280, 25 fps.
Frames extraídos com FFmpeg (via `imageio-ffmpeg`, 1 fps + inspeção dos
39 quadros). **É um processo físico de colagem em papel — não há
interface de software, nenhum parâmetro, nome de controle ou valor na
tela.** Qualquer "parâmetro observado" seria invenção; abaixo, o que é
fato do vídeo e o que é desenho meu a partir dele.

### Progressão observada (fatos)

1. **0–7 s** — pôster intacto (4 línguas dos Stones em 2×2) sobre base de
   corte; medição com régua e cortes verticais com estilete.
2. **8–16 s** — o pôster vira dezenas de **tiras verticais finas**; elas
   são remontadas lado a lado sobre papel branco, com viradas que geram
   o padrão em zigue-zague espelhado (as bocas viram losangos).
3. **17–24 s** — a folha remontada é **cortada em tiras horizontais**.
4. **25–33 s** — as tiras são remontadas de novo; surge uma **grade de
   retângulos minúsculos** (mosaico), e o motivo (uma língua) reaparece
   fragmentado, com cacos em losango nas bordas.
5. **34–39 s** — resultado final: **mosaico em grade com fundo branco
   entre as peças (grout)**, cores originais sem tratamento, motivo
   reconhecível e ampliado em relação ao quadrante original.

### Incertezas (declaradas)

- A regra exata das viradas (quais tiras, em que ordem) não é legível
  quadro a quadro; adotei a leitura mais consistente com o zigue-zague:
  **tiras alternadas viradas de ponta-cabeça em cada eixo**. É uma
  aproximação rotulada, não um fato.
- Não há X/Y, escala nem slider no vídeo — ver tabela abaixo.

## Implementação (nó `collage`, categoria Style)

Núcleo puro por pixels (`COL_PURO_INI…FIM`, `colAplica`), determinístico:

- **S0** = imagem original; **S1** = tiras verticais ímpares viradas na
  vertical; **S2** = faixas horizontais ímpares viradas na horizontal
  sobre S1 (mosaico tecido). Grout = linhas de fundo nas fronteiras das
  tiras, nascendo com cada estágio.
- **Instant (0–100)**: `a = smoothstep(t·2)`, `b = smoothstep(t·2−1)`;
  mistura S0→S1→S2. 0 = inicial do vídeo; 50 = estágio das tiras;
  100 = final do vídeo. Padrão 100.
- Runner `fx7Canvas`: aplica o núcleo na resolução de trabalho do
  editor e compõe com Position/Scale/Mix sobre o fundo.

### Parâmetros — proveniência

| Parâmetro | Origem |
|---|---|
| Instant (0–100, def 100) | Pedido do usuário; mapeia os estágios 1→5 acima |
| Strips (4–80, def 32) | Derivado: contagem de tiras do vídeo (~dezenas) |
| Grout % (0–40, def 10) + Background (def branco) | Derivado: fundo branco entre peças no final |
| Position X/Y (−100..100, def 0), Scale (10–400, def 100) | **Adicionados** (pedido do usuário; não existem no vídeo físico) |
| Mix (0–100, def 100) | Adicionado: convenção de saída do editor |

Grupos `SEC` **recolhidos por padrão**: Instant / Timeline, Position,
Appearance, Output. Sem imagem ligada, o nó devolve null como os demais
nós de efeito. Testes: `tests/collage.test.mjs` (31 checks — fases,
espelhos por pixel, grout, determinismo, wiring) + comparação visual dos
estágios gerados com os quadros do vídeo.
