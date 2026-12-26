# sticker

## Integração e decisão de arquitetura

Análise feita antes de implementar: os nós são descritores em `NODE_TYPES`, a execução passa por `RUN`/`evalNode`, o cache e a invalidação propagam para os nós seguintes, e os efeitos CPU existentes usam `fxStudioRun`/`fx7Canvas` para voltar ao pipeline WebGL. `serialize`/`restoreGraph` já guardam os parâmetros e as transformações; arquivos de imagem pertencem ao `imageStore` e o projeto completo os reabre via `loadGraphData`. Os controles compartilhados são `makeSlider`/`makeEnum`/`makeColor`, com `setParam`, `markDirty`, `requestRender` e `commit`.

A ferramenta usa esses mecanismos, sem substituir o editor. Registro: **`stickerWorkshop`**, título **sticker**, categoria **compose** (composição), uma entrada Imagem e a saída de imagem padrão. Disponível na busca por Oficina, adesivo, sticker, holográfico, glitter etc. A saída passa pelo mesmo cache, bypass, transformação/animação e propagação dos outros efeitos.

Extensões locais:

- Editor próprio de seis abas, montado com os mesmos widgets de parâmetros. **Painel lateral** move os controles existentes para a lateral esquerda no desktop, deixando o Preview visível; Fechar devolve-os ao nó. No mobile, painel rolável e controles de toque.
- Overlay SVG para lasso/luz/dobra. Reutiliza a câmera `pv` e a homografia da transformação do nó para projetar/desprojetar coordenadas. Não integra o arquivo exportado. Em Luz/dobra, só as duas alças interceptam eventos; o resto mantém o pan. Durante o lasso, a superfície da imagem captura o gesto, e a roda continua chegando ao zoom original. **Pan / transform** libera as alças genéricas do editor.
- Importar, colar ou soltar uma imagem no painel cria/reutiliza um nó **Image** normal conectado à entrada. Não há segundo armazenamento de arquivos. O botão de clipboard depende de permissão do navegador; Ctrl+V e arquivo são alternativas.
- Exportador PNG específico para escolher 1x/2x e incluir/excluir sombra projetada. Uma Image ligada diretamente, sem transformação própria, fornece o arquivo original, sem herdar seu limite de resolução usual de 2048 px. Cadeias de efeitos usam os pixels avaliados da entrada; não se inventam detalhes perdidos por uma redução anterior. A transformação final do nó reutiliza `animApply`.

A única alteração no widget numérico compartilhado é reconhecer a lateral em coordenadas de tela, sem dividir o gesto pelo zoom do grafo. Captura de ponteiro adicional é restrita ao novo nó. Os descritores dos **206 nós anteriores** permanecem idênticos aos contratos de teste existentes.

## Como usar

1. Adicione **sticker** no menu de nós e conecte uma imagem, ou use o campo de upload na aba Imagem. É possível arrastar um arquivo para o painel e colar uma imagem com Ctrl+V.
2. Abra **Painel lateral** para editar no desktop, ou mantenha os controles no nó.
3. Ajuste Imagem e Forma. Para fontes já recortadas, escolha **Preservar alfa original**.
4. Em Material, escolha o Mapa. **Lasso poligonal**: clique nos vértices no Preview e use **Finalizar seleção**, ou duplo clique. **Lasso livre**: arraste e solte. Combinação e feather são parâmetros do nó. Sem seleção, o mapa cobre todo o adesivo; se a primeira operação for Subtrair, ela subtrai da seleção total.
5. Ative Inclinar ou Dobrar. Use **Editar no Preview** / **Luz / dobra** e arraste ☀ ou ◇. Os valores numéricos são atualizados durante o gesto; solte para registrar uma etapa de histórico. Cancelar um gesto de ponteiro restaura seus parâmetros iniciais.
6. Em Luz, escolha 1x/2x e clique em **Exportar PNG transparente**. A exportação geral do editor continua disponível para exportar a composição e os nós seguintes.

## Parâmetros e construção

| Aba | Parâmetros |
|---|---|
| Imagem | Remover fundo / preservar alfa; tolerância; suavização; escala; rotação; espelhar horizontal/vertical |
| Forma | Espessura e cor da borda; arredondamento; suavização; ativar sombra; distância, blur, opacidade; incluir sombra no PNG |
| Material | Base branco fosco/vinil/transparente e cor; mapa nenhum/holográfico/glitter/metálico/fosco; intensidade; escala do padrão; reflexo especular; combinação substituir/adicionar/subtrair; feather; inversão; seleção vetorial normalizada |
| Dobras | Desligada/inclinar/dobrar; canto; tamanho; ângulo do vinco; curvatura; cor opaca do verso |
| Rasgos | Borda; posição; profundidade; largura; irregularidade; semente determinística |
| Luz | X/Y; intensidade; temperatura; resolução do PNG |

Todas as medidas espaciais do efeito são relativas ao lado menor da imagem, não ao zoom da interface. O recorte ocorre antes da transformação da arte. Uma distância chamfer de duas passagens aproxima a dilatação arredondada do contorno em O(pixels). Ordem dos materiais: base/arte, mapa limitado pela seleção e pelo alfa, detalhe especular, rasgo/dobra, sombra projetada. A mesma luz orienta material, reflexo, sombra do verso e sombra projetada.

O lasso salva operações vetoriais, não bitmaps em tamanho fixo. As operações booleanas são rasterizadas com composição Canvas 2D, seguidas de feather/inversão, e o material nunca aumenta o alfa do adesivo. O overlay mostra limites das operações, não uma segunda máscara de exportação.

As dobras removem a região do canto e refletem sua silhueta real no vinco; Inclinar comprime essa reflexão para sugerir levantamento. O verso é preenchido com papel opaco e iluminação, **não** com a arte espelhada translúcida. Rasgos removem uma faixa irregular e desenham uma linha de fibra branca na seção do papel. Nenhuma dessas operações modifica o arquivo de entrada.

Seleção, material e demais parâmetros já entram no JSON normal do nó e no histórico. O projeto completo conserva os arquivos pelo mecanismo existente de imagens. Não são persistidos: aba aberta, painel aberto, ferramenta ativa e polígono ainda não finalizado.

## Limites honestos

- **Recorte por cor conectada às bordas, não segmentação semântica/IA.** Funciona melhor com fundos simples. Cabelo, vidro, objetos de cor semelhante ao fundo, fotografias de cenários e múltiplos objetos exigem alfa preparado ou ajustes externos. Não há reconhecimento automático do objeto principal.
- **Óptica e dobras 2D simuladas**, não renderização física/3D nem textura holográfica angular real. A geometria do verso é refletida; a arte frontal não aparece no verso. Dobras são ancoradas à caixa da silhueta: em formatos muito côncavos pode não existir material no canto escolhido.
- Arredondamento e distância do contorno são aproximações raster. Feather suaviza para ambos os lados do limite, intencionalmente. Reflexo de Detalhe é uma camada global separada do Mapa selecionado.
- A tela não aumenta automaticamente: borda, transformação, dobra, rasgo e sombra que ultrapassam as dimensões de saída são cortados. A escala inicial de 90% deixa espaço para a borda.
- PNG 2x é ampliação, não super-resolução. Máximo **20 milhões de pixels e 8192 px por lado**; acima disso, a exportação informa erro em vez de reduzir silenciosamente. Fontes que já passaram por efeitos reduzidos mantêm essa resolução avaliada.
- CPU/Canvas 2D, com saída no pipeline WebGL existente. Em prévia rápida, o trabalho do efeito é limitado a **480 px no lado maior**, retornando as dimensões de prévia esperadas pelo editor. A opção Full resolution/exportação usa os pixels completos. Não há promessa de 60 FPS, worker ou execução sem bloqueio em arquivos grandes.
- Seleções limitadas a 128 operações e 2048 pontos por operação para conter JSON/custo. O polígono corrente não finalizado não faz parte do projeto.
- O PNG da ferramenta representa este nó, não os efeitos posteriores. A exportação geral do editor representa a composição completa.

## Validação executada

### Testes automatizados

- **76 arquivos `tests/*.test.mjs` passaram.** Incluem `sticker-workshop.test.mjs`: registro, seis abas, chave de fundo conectada sem mutação da fonte, detalhe branco interior preservado, alfa vazio, distância do contorno, quatro cantos × dois modos de transformação do verso, validação de seleção.
- Contratos dos 206 nós antigos mantidos; teste de seções passou para **207** tipos.
- `scripts/check-node-bounds.cjs`: **207 tipos × desktop / grafo mobile / painel mobile de 350 px**, zero transbordamentos e zero exceções em cada cenário.
- JavaScript inline passou na análise de sintaxe; `git diff --check` passou.

### Chromium real / Canvas 2D / SwiftShader

`scripts/check-sticker-workshop.cjs`, dependências fora do Git. Também registrado no job de navegador do CI; isso registra o teste, não afirma que um workflow remoto já rodou nesta branch.

Verificado:

- Recorte, detalhe branco interno, contorno branco e fonte intacta.
- Materiais holográfico, glitter, metálico e fosco alteram os pixels; seleção impede mudanças do Mapa fora dela; inversão, substituir/adicionar/subtrair e feather respeitados.
- Inclinar e Dobrar geram saídas diferentes, com amostras interiores de verso **alfa 255** e cor de papel, não vermelho da frente. PNG codificado foi reaberto e confirmou transparência, borda e verso opaco.
- Rasgo remove a região esperada e preserva a borda oposta. Alterar luz modifica o material. Sombra projetada aparece e pode ser excluída no PNG da ferramenta.
- Escala/rotação/espelhamento mantêm o exterior transparente.
- Nó conectado a Brightness, propagação e alfa no readback WebGL; cache rápido não usado indevidamente para exportação.
- Dimensões 256×256 e 512×512 no exportador. Arquivo de 2304×128 enviado pelo upload exportou **2304×128**, sem redução para 2048.
- Upload pelo input real; eventos de colagem e drop com arquivo; abas clicadas, digitação numérica, mouse nas alças de luz/dobra, lasso poligonal e livre, zoom de roda; undo/redo de parâmetro e operações de seleção.
- Transformação de opacidade aplicada na exportação e ida/volta da projeção de um nó com deslocamento/rotação/escala.
- JSON com imagens serializado e carregado em **outra página de navegador** por `loadGraphData`; parâmetros e seleção iguais, imagem renderizável.
- Clique no botão real de exportação, download do PNG e decodificação desse arquivo: pixels transparentes e opacos confirmados. Abas por toque emulado e contenção da lateral em 390×844. Zero exceções de página.
- Inspeção das imagens exportadas de dobra, inclinação, rasgo e holográfico e capturas desktop/mobile.

Medição local indicativa, Chromium headless/SwiftShader (não benchmark de hardware do usuário): cena com material+dobra+rasgo, mediana de três execuções a 480×360 **~271 ms**; render direto a 720×540 ~624 ms; render de 1600×1200 **~1179 ms**. A prévia do nó usa o limite de 480, não o render direto de 720. Uma entrada panorâmica de 2304×128 produziu a prévia usual de 720×40 em ~56 ms. Não são metas ou garantias de FPS.

### Ainda depende de validação visual/do usuário

Fotografias reais variadas, cabelo/vidro, extremos de dobra/curvatura nos quatro cantos, rasgos em silhuetas côncavas, todos os materiais em sobreposição e todas as combinações de transformação 3D/animação. O teste de upload é PNG sintético; JPEG/WEBP/GIF aproveitam o importador existente, mas não tiveram novo teste específico. Clipboard foi exercitado por evento com arquivo, não por permissão real do sistema operacional. Toque emulado não substitui Android físico/WebView; GPU física, consumo de memória em 20 MP, exportação pelo APK e aparência em apps de destino não foram validados.

## Arquivos

- `index.html`: registro, layout dos parâmetros, renderizador, abas/lateral, overlay, importação e PNG; integração mínima no ciclo de Preview e restauração.
- `tests/sticker-workshop.test.mjs`: testes puros novos.
- `tests/node-sections.test.mjs`: inclui o novo tipo, sem relaxar os contratos dos tipos antigos.
- `scripts/check-sticker-workshop.cjs`: teste de navegador, PNG, interação e reabertura.
- `.github/workflows/tests.yml`: registra testes novos e evita contagem fixa no nome da varredura.
- Este documento.

PNGs, screenshots, dependências e relatórios de execução foram gerados em `/tmp`, não são assets de produção nem entram no Git. Sem aumento de versão, PR ou publicação automática nesta entrega.
