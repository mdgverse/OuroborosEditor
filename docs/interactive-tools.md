# Interactive Tools 1.15.0 — casca sobre o editor convencional

Correção crítica da 1.14. A primeira versão do Interactive Tools era um
editor raster independente (canvas próprio, camadas próprias, histórico
próprio) que duplicava — pior — funcionalidades do editor. Isso foi
removido. A partir da 1.15, o Interactive Tools é uma **casca (wrapper)**:
muda **como** se interage com o editor, nunca **como o editor funciona**.

## Princípio

Nenhum nó, controle, menu ou motor foi recriado:

| Peça | De onde vem |
|---|---|
| Nós e parâmetros | os mesmos objetos `nodes`/`NODE_TYPES` do grafo |
| Controles do painel Propriedades | o próprio elemento `.nbody` do nó, **movido** (nunca clonado) para o painel e devolvido ao sair |
| Prévia central | o mesmo elemento `.preview`/`#gl`, movido para o palco e devolvido ao sair |
| Adicionar nó | o mesmo menu Add (`openAddMenu`, Wheel/Gallery com busca) |
| Inserir efeito num link | `removeLink` + pending de inserção (`addNodeAt`) — o mesmo caminho de soltar um fio no vazio; cancelar restaura o link |
| Inserir nó existente | `insertNodeInLink` — o mesmo de arrastar um nó livre sobre o fio |
| Excluir nó | `removeNode` — reconecta entrada→saída como no editor |
| Processamento | `evalNode`/`RUN` de sempre |
| Bypass | campo novo `n.bypass` honrado **no `evalNode`**: em bypass o nó devolve a entrada principal intacta. Vale nos dois ambientes, salva no projeto (`serialize`/`restoreGraph`) e tem botão ⏻ no cabeçalho do nó e no painel |

## Como funciona

- **Esquerda — Fluxo**: a cadeia de nós que alimenta o Output (seguindo a
  entrada principal/`preferIn` de cada nó), na ordem de processamento, com
  índice, estado de bypass, botão ＋ (inserir efeito no link que alimenta
  aquele nó) e ⏻ (bypass). Abaixo, **Todos os nós** lista os que estão fora
  do fluxo; ⇥ insere um nó livre no fluxo.
- **Centro — Palco**: a prévia ao vivo do nó em foco (a mesma prévia do
  editor, com seus overlays e interações próprias).
- **Direita — Propriedades**: os controles reais e completos do nó em foco
  (todos os parâmetros, sem versão simplificada), mais Bypass,
  “Inserir antes deste”, “Ver no grafo” e “Excluir nó”.
- Clicar num nó foca ele: seleção (`selected`), prévia (`previewId`) e
  propriedades acompanham. Commits do grafo atualizam a casca
  (`window.__itCommit`).
- **Adicionar nó** abre o menu real sobre o palco (`posicionaAddMenu`
  reconhece o modo e usa o retângulo do palco; o `#addMenu` é movido para o
  `body` enquanto o ambiente está ativo e devolvido ao sair).
- **Inserir efeito no fluxo**: remove o link alvo, abre o menu com
  `{outId, insertTo, restore}`; o nó escolhido entra no meio
  (origem → efeito → destino). Esc/cancelar restaura o link original.

## Bypass (liga/desliga de efeito intermediário)

`n.bypass` é avaliado em `evalNode` antes de chamar `RUN`: o resultado é a
entrada principal (`preferIn` ou a primeira válida), sem tocar em links,
parâmetros ou cache dos vizinhos além do `markDirty` normal. O estado
aparece esmaecido no cabeçalho do nó, persiste no arquivo do projeto e em
projetos antigos (sem o campo) vale `false` — nada quebra.

## Compatibilidade e legado

- Projetos de qualquer versão abrem iguais; o Node Editor não mudou de
  comportamento, exceto pelo botão ⏻ (aditivo) nos nós com entrada.
- Projetos salvos na 1.14 com camadas do ambiente antigo: o pacote continua
  **preservado no arquivo** (campo `it.legacy`), mas não é mais editável —
  aquele editor paralelo foi descontinuado por decisão de arquitetura; o
  grafo e seus nós nunca dependeram dele.
- A preferência de modo continua em `localStorage['ouroboros:ui-mode']`,
  fora dos dados do projeto.

## Testes

`tests/interactive-tools.test.mjs` executa as funções reais extraídas do
`index.html` (`connect`, `insertNodeInLink`, `evalNode`, `removeNode`,
cadeia/bypass puros) sobre um grafo simulado: criar e conectar, inserir
efeito no meio do link e ver o fluxo processar, editar parâmetro e ver o
resultado mudar, bypass liga/desliga sem tocar nos links, segundo efeito
encadeado e exclusão reconectando — além das asserções de integração da
casca (movimentação de elementos reais, pending de inserção, persistência).

## 1.17.0 — camadas automáticas e efeitos contextuais por camada

- **Organização automática**: colar (Ctrl+V) ou importar uma imagem nova
  chama itAutoLayerPosition: cria o Layer Position se não houver (já
  ligado ao Output), reaproveita o existente e conecta a imagem na
  próxima entrada livre a partir da Layer 2 (a Layer 1 é a base), sem
  sobrescrever ligadas; além das 6 entradas iniciais, addLayer expande.
  Na HOME, o projeto novo já nasce Image → Layer Position (Layer 2) →
  Output (flag autoCamadas em ssOpenImageFile; o caminho normal de abrir
  imagem não mudou). Substituir a imagem de um nó existente não toca nas
  conexões.
- **Efeito por camada**: a seção "Camadas (Layer Position)" lista cada
  entrada com sua fonte (layerRotulo real). Selecionar uma camada foca a
  cadeia dela; "＋ Efeito na camada selecionada" insere o efeito no link
  que alimenta só aquela entrada (o mesmo itInserirNoLink genérico —
  vale para qualquer efeito, sem lógica por tipo). A cadeia da camada
  (fonte → efeitos → Layer Position) é exibida com bypass individual
  (nodeSetBypass de sempre). Excluir um efeito usa removeNode e
  reconecta a camada.
- Testes: o harness funcional executa itAutoLayerPosition/connect/
  insertNodeInLink/evalNode/removeNode reais — 4 imagens coladas nos
  slots 1–4 (Layer 2–5), efeito só na camada da 3ª imagem, edição de
  parâmetro, bypass, exclusão reconectando e expansão até a Layer 7.

## 1.18.0 — conexão interativa pelos sockets de saída

- Clicar no **socket de saída real** de um nó (no painel de propriedades),
  no botão **●** de qualquer item do fluxo/Todos os nós ou em
  **➜ Conectar saída…** abre o painel flutuante `#itConnPanel`.
- **Nó existente**: lista TODOS os nós do projeto (não só os visíveis no
  fluxo — a mesma liberdade de ligar no Mask (brush)), com cada entrada
  identificada: livre, multi (aceita vários), ocupada (avisa que vai
  substituir), incompatível ou loop — as duas últimas bloqueadas.
  Layer Position/Perspective Warp lotados oferecem criar a entrada nova.
- **Nó novo**: tipos compatíveis por categoria, com a mesma busca
  tolerante do menu Add (`buscaCasa`) e as mesmas indisponibilidades
  (`addIndisponivel`); escolher cria o nó ao lado da fonte e liga na
  entrada preferida compatível.
- **Tipos de dado** derivados dos rótulos do próprio editor
  (`itSocketTipo`/`itIndicesCompativeis`, puros e testados): Palette e
  Audio são dados próprios; o resto é imagem. Tudo termina no
  `connect()` real — loop, multi-in, expansão de camadas e dirty
  seguem as regras do Node Editor; cancelar (Esc/clique fora/✕) não
  toca no grafo; conectar fecha o painel e foca o destino.
- Testes executam as funções reais: tipos, índices com preferIn,
  conectar existente (incl. Palette → socket Palette mudando a
  avaliação), criar+conectar novo, recusa de incompatível sem deixar
  nó órfão, multi-in preservando as duas fontes, loop recusado e
  cancelar sem efeito.

## Rastreio de conexão (1.30.0)

Clicar num socket — de entrada ou de saída, no painel do nó em foco ou
no botão ● do fluxo — destaca o caminho completo **origem → destino**
daquela ligação: para trás pelas entradas principais, para frente por
todas as saídas (ramificações incluídas), sempre sobre os links reais
(`itRastreia`, puro e testado). Itens do fluxo, nós, sockets e fios do
caminho ganham destaque âmbar (o socket clicado pulsa) e o resto
escurece; uma barra no topo do fluxo escreve a cadeia por extenso
("A → B → C · origem: A → destino: C").

- Socket sem ligação: a barra avisa "Socket sem conexão" e some em
  ~2,6 s — nunca um clique silencioso.
- O clique no socket de saída mantém o comportamento da 1.18.0 (abre o
  painel de conexão) — o rastreio acontece junto, não no lugar.
- Dismissal: clicar fora (menos socket/barra/painel), Esc (sem brigar
  com o Esc do painel de conexão), o ✕ da barra, ou sair do modo
  Interactive — o CSS inteiro do rastreio vive atrás de `body.it-mode`,
  então os outros modos não mudam em nada.
- Edições com o rastreio ativo: `itFlowRender` e o fim do `drawLinks`
  reaplicam as classes (o redesenho apaga a classe dos fios), então
  conectar, remover e mover nós mantêm o rastro correto; se o nó
  rastreado é excluído, o rastreio limpa sozinho.
