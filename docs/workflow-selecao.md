# Salvar só os nós selecionados em Workflows (1.36.0)

Extensão do Ctrl+S → **Salvar em Workflows** (que continua salvando o
grafo inteiro, intacto). No mesmo diálogo, o campo **"Salvar o quê?"**
oferece:

- **Grafo inteiro** — comportamento de sempre;
- **Só os nós selecionados (N)** — desabilitado quando não há seleção
  (com a dica de como selecionar: caixa de arrasto ou Shift/Ctrl+clique,
  os mesmos gestos de multi-seleção do editor, toque incluso).

## O que entra na seleção salva

- Cada nó selecionado **exatamente**: tipo, todos os params (arquivos,
  rampas, paletas e demais dados embutidos viajam nos params, como no
  arquivo de projeto), `collapsed`, `tf` e as **imagens** dos nós —
  embutidas no registro (`rec.imgs`, mesmo formato do `.nodeimg.json`)
  e recriadas como imagens novas da loja ao restaurar.
- **Ligações internas** (as duas pontas na seleção), remapeadas.
- Posições originais — o layout relativo volta idêntico (o "Adicionar"
  desloca o bloco inteiro para a direita do grafo atual, como já fazia).

## Ligações externas (decisão explícita)

Link com uma ponta fora da seleção **não é restaurado** (restaurar
apontaria para um nó que não veio junto). Em vez de sumir em silêncio,
ele é registrado em `rec.ext` (`{no, dir: 'in'|'out', entrada|saida}`)
e:

- o diálogo avisa antes de salvar;
- o status ao salvar conta quantas externas foram anotadas;
- **Aplicar** e **Adicionar** avisam de novo ao restaurar, para o
  usuário reconectar onde faltar.

Nós de fora nunca são salvos "por estarem ligados" à seleção.

O registro mora na mesma loja IndexedDB dos demais workflows (sobrevive
a restart, entra no Backup/Restore) e aparece na mesma aba
**⭐ Meus Workflows**, marcado com "• seleção" no card. O botão
**Atualizar** continua substituindo pelo grafo inteiro atual (e limpa
`sel`/`ext`/`imgs` antigos para não deixar dado pendurado).

Testes: `tests/workflow-selecao.test.mjs` (27 checks: cadeia, ramo,
nó único, seleção vazia, cópia profunda, externas nos dois sentidos,
diálogo e restauração) e `tests/save-destination.test.mjs` (57) intacto.
