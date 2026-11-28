# Color Ramp ← socket Palette (1.33.0)

O nó **Color Ramp** ganhou um segundo socket de entrada, **Palette**
(o `Fac` continua sendo o primeiro — links e projetos antigos intactos).
Ligar uma imagem ali transforma a imagem em fonte viva dos stops da
rampa, sem virar outro nó e sem tocar no fluxo manual.

## Extração

- Reusa o motor do Palette From Image (`palExtrai`, cluster com
  distância mínima OKLab — sem quase-duplicatas, determinístico) sobre a
  imagem reduzida (máx. 144 px).
- **Palette stops** (2–16, padrão 6) e **Palette order**:
  - *Luminance* — sombras → luzes (cobre a faixa tonal);
  - *Hue* — círculo cromático, neutros no fim por lightness;
  - *Image position* — progressão dominante esquerda→direita
    (centroide x de cada cor na imagem).
- Posições sempre distribuídas de 0 a 1. Os stops gerados viram
  `params.paradas` comuns: posição, cor, adicionar, remover e reordenar
  no editor de rampa funcionam como sempre.

## Quando gera (e quando NÃO gera)

- **Automático, só sem risco**: primeira geração com os stops ainda no
  padrão preto→branco, ou quando os stops atuais são idênticos aos da
  última geração (hash em `params.palHash` — ninguém editou). Trocar a
  imagem nesse estado regenera sozinho.
- **Nunca sobrescreve edição manual**: se o usuário mexeu nos stops e a
  imagem muda, o nó mantém os stops e avisa na linha Palette ("…your
  edited stops were kept — press Extract…").
- **Extract stops from image**: regenera sob demanda a qualquer momento
  (com `commit()` — entra no undo). Sem imagem ligada, avisa e não mexe.
- Projeto legado com stops próprios + primeira conexão cai na regra de
  proteção: não apaga o trabalho de ninguém.
- Editor de rampa aberto acompanha os stops quando eles são gerados.

Sem nada no socket Palette, o comportamento é exatamente o de antes.
Testes: `tests/ramp-palette.test.mjs` (30 checks, incluindo a função real
de processamento com canvas stub) e `tests/ramp-generator.test.mjs` (87).
