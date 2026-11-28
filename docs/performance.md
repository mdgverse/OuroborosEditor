# Limpeza e performance (1.29.0)

## Auditoria de código morto — resultado

Varredura cruzada do `index.html` (43,6 mil linhas), `tests/`,
`scripts/`, `android/` e assets:

- **Funções**: 1.552 declaradas; **nenhuma sem uso**. Os dois únicos
  nomes que aparecem uma vez são IIFEs (`abInit`, `startScreenInit`),
  executadas na declaração — falsos positivos confirmados à mão.
- **Constantes de topo**: nenhuma órfã (`$`/`$m` são usados; o regex
  de fronteira de palavra não enxerga `$`, conferido manualmente).
- **Shaders**: 98 declarados, todos referenciados (direto ou por
  string de dispatch).
- **Nós × avaliadores**: 196 tipos, todos com runner (direto ou
  `n =>`); nenhum runner órfão.
- **CSS**: 448 classes, nenhuma sem referência fora da folha.
- **Debug/comentários**: zero `console.log`, zero bloco comentado,
  zero TODO/FIXME (um "TODOS" em comentário, falso positivo).
- **Assistente removida (1.19.0)**: zero referências a Nala.
- **Android**: bridge `AndroidSave` ↔ shim `AndroidBridge`
  consistente; nenhum hook nativo órfão.
- **Assets/community/scripts**: vivos (shapes do ASCII carregados por
  fetch; feed da comunidade gerado por `scripts/community.mjs`).

**Conclusão: não havia código morto apagável com segurança.** O que
parecia suspeito e foi **mantido de propósito**: os caminhos de
migração de projetos antigos (`psNorm` e valores legados, ASCII
`legacy`, normalizações 0..255/0..100, `abDeLegado`) — são
compatibilidade de leitura, não código morto; e os helpers `*Clamp`
por módulo puro, que existem para os blocos puros serem extraíveis
pelos testes sem o app inteiro.

## Gargalos medidos e otimizados (antes → depois, neste ambiente)

Benchmarks Node dos núcleos puros (o mesmo código que roda no
navegador/APK):

| Caminho | Antes | Depois | Ganho |
|---|---|---|---|
| `reprintRender` 512×512, padrões | 903 ms | 468 ms | 1,9× |
| `worldSuaviza` 640×640, 12 passes | 141 ms | 49 ms | 2,9× |

1. **Reprint**: a amostragem bilinear alocava um array por amostra e a
   separação CMYK completa (4 canais) era calculada até 20× por pixel
   (4 canais × amostra + 4 vizinhos do spread). Agora buffers
   reutilizados e separação de um canal por vez. **Matemática
   idêntica** — checksum da saída inalterado (1460519 no benchmark) e
   a suíte do Reprint verde.
2. **worldSuaviza** (Chrome/Flame/Extrude do World, até ~18 passes):
   interior sem checagem de borda por tap, na mesma ordem de soma;
   bordas pelo laço original renormalizado. **Bit a bit idêntico** —
   provado contra a implementação ingênua em
   `tests/perf-cleanup.test.mjs` (inclui 3×3 e tamanhos ímpares).
3. **markDirty → Glass Studio**: toda marcação de sujeira (cada tick
   de slider) varria o DOM de todos os nós Glass do grafo. A
   visibilidade do Glass só depende dos params dele e do link do
   socket Texture — ambos passam pelo conjunto sujo (connect/
   removeLink chamam `markDirty(to)`). O refresh agora só toca os
   Glass dentro do conjunto sujo; sem Glass no grafo, custo zero.

## Já estava otimizado (medido/conferido, sem mexer)

Avaliação do grafo com dirty propagation + cache por nó + pool de
texturas, preview em escala reduzida com parâmetros remapeados
(FX_FAST), coalescing de renders por animation frame com
espaçamento adaptativo quando o preview passa de 90 ms, e undo por
snapshot serializado com deduplicação (`commit` só empilha se o
estado mudou).

## Não corrigido (e por quê)

- **Núcleos CPU por-pixel (World/Reprint/PCB) em resolução cheia no
  export**: mover para Worker/OffscreenCanvas exigiria reescrever o
  caminho de avaliação (que hoje é síncrono e compartilhado entre
  preview/export) — risco alto de regressão visual; fica como
  trabalho futuro, com os núcleos já 2–3× mais rápidos.
- **`index.html` único de ~2,4 MB**: o parse inicial é o custo de
  partida; dividir o arquivo mudaria o build do APK/Pages inteiro.
- **commit() serializa o grafo a cada alteração confirmada**: é o
  preço do undo/autosave instantâneos; já deduplicado por comparação
  de string.

## Tradeoffs

Nenhum. As três otimizações preservam a saída exatamente (checksum e
equivalência bit a bit nos testes); nenhum controle, padrão ou
formato de projeto mudou.
