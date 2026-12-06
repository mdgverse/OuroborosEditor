/* Salvar SÓ os nós selecionados em Workflows (extensão do Ctrl+S →
   Salvar em Workflows): conteúdo completo + ligações internas; as
   externas ficam registradas em rec.ext e NÃO são restauradas. O
   salvamento do grafo inteiro continua como sempre foi. */
import fs from 'node:fs';
import { ok, resumo } from './kit.mjs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const trecho = (ini, fim) => {
  const a = html.indexOf(ini);
  const b = html.indexOf(fim, a + 1);
  if (a < 0 || b < 0) throw new Error('trecho não encontrado: ' + ini);
  return html.slice(a, b);
};
const P = new Function(trecho('/* SV_PURO_INI */', '/* SV_PURO_FIM */') + '\nreturn { wfGraphToTemplate, wfSelecTemplate, svDeslocInsercao };')();

/* grafo de mentira: cadeia 1→2→3, ramo 2→4, externo 9→2 e 3→9 */
const dado = () => ({
  wireCurve: { mode: 'curve', tension: 20 },
  nodes: [
    { id: 1, type: 'image', x: 10, y: 20, params: { file: 'a.png' } },
    { id: 2, type: 'blurStudio', x: 300, y: 20, params: { radius: 9 }, collapsed: true },
    { id: 3, type: 'hsv', x: 560, y: 20, params: { hue: 30 } },
    { id: 4, type: 'xerox', x: 560, y: 260, params: {} },
    { id: 9, type: 'fill', x: 10, y: 300, params: { color: '#fff' } },
  ],
  links: [
    { from: 1, to: 2, input: 0, out: 0 },
    { from: 2, to: 3, input: 0, out: 0 },
    { from: 2, to: 4, input: 0, out: 0 },
    { from: 9, to: 2, input: 1, out: 0 },
    { from: 3, to: 9, input: 0, out: 0 },
  ],
});

/* ---------- 1. template da seleção (puro) ---------- */
{
  const t = P.wfSelecTemplate(dado(), new Set([1, 2, 3]));
  ok(t.nos.length === 3 && t.nos.map(n => n[0]).join(',') === 'image,blurStudio,hsv', 'só os nós selecionados entram (nem um a mais)');
  ok(t.liga.length === 2 && JSON.stringify(t.liga) === '[[0,1,0,0],[1,2,0,0]]', 'ligações internas preservadas com índices remapeados');
  ok(t.ext.length === 3 && t.ext.some(e => e.dir === 'in' && e.no === 1 && e.entrada === 1) && t.ext.some(e => e.dir === 'out' && e.no === 2 && e.saida === 0) && t.ext.some(e => e.dir === 'out' && e.no === 1),
    'externas registradas (entrada de fora, saída p/ fora e o ramo cortado 2→4)');
  ok(t.nos[0][3].file === 'a.png' && t.nos[1][3].radius === 9, 'conteúdo/params completos de cada nó');
  ok(t.nos[1][4] && t.nos[1][4].collapsed === true, 'estado (collapsed) viaja junto');
  ok(t.nos[0][1] === 10 && t.nos[2][1] === 560, 'posições originais preservadas (layout relativo intacto)');
  /* ramo: selecionar 2,3,4 mantém os dois ramos internos */
  const r = P.wfSelecTemplate(dado(), new Set([2, 3, 4]));
  ok(r.liga.length === 2 && r.nos.length === 3, 'grupo com ramificação: ramos internos religados');
  /* um nó só, sem ligações */
  const u = P.wfSelecTemplate(dado(), new Set([3]));
  ok(u.nos.length === 1 && u.liga.length === 0 && u.ext.length === 2, 'nó único: sem internas, externas anotadas');
  /* nada selecionado */
  const v = P.wfSelecTemplate(dado(), new Set());
  ok(v.nos.length === 0 && v.liga.length === 0 && v.ext.length === 0, 'seleção vazia → template vazio (o diálogo nem habilita)');
  /* cópia profunda: mexer no template não toca o grafo */
  const d2 = dado(); const t2 = P.wfSelecTemplate(d2, new Set([2]));
  t2.nos[0][3].radius = 999;
  ok(d2.nodes[1].params.radius === 9, 'params copiados em profundidade');
  /* grafo inteiro pelo caminho antigo segue igual */
  const tudo = P.wfGraphToTemplate(dado());
  ok(tudo.nos.length === 5 && tudo.liga.length === 5, 'wfGraphToTemplate (grafo inteiro) inalterado');
}

/* ---------- 2. diálogo: escolha de escopo no mesmo lugar ---------- */
{
  const dlg = trecho('function svSalvarWorkflowDialog() {', 'async function loadGraphFile');
  ok(/Salvar o quê\?/.test(dlg) && /Grafo inteiro/.test(dlg) && /Só os nós selecionados/.test(dlg), 'as duas opções no diálogo de salvar workflow');
  ok(/escopo === 'sel' \? wfUsuarioSalvarSel\(nome, desc\) : wfUsuarioSalvar\(nome, desc\)/.test(dlg), 'escopo decide a função de salvar (inteiro = a de sempre)');
  ok(/val === 'sel' && !nSel/.test(dlg) && /b\.disabled = true/.test(dlg), 'sem seleção, a opção nasce desabilitada (nada de salvar vazio em silêncio)');
  ok(/Selecione nós no editor/.test(dlg), 'dica clara de como habilitar');
  ok(/Ligações para nós de fora são anotadas e NÃO restauradas/.test(dlg), 'o comportamento das externas é dito antes de salvar');
}

/* ---------- 3. salvar/restaurar: imagens, externas, biblioteca ---------- */
{
  const salvar = trecho('async function wfUsuarioSalvarSel', 'async function wfUsuarioSalvar(');
  ok(/wfSelecTemplate\(data, ids\)/.test(salvar) && /sel: true, ext: tpl\.ext/.test(salvar), 'registro guarda sel + ext');
  ok(/mediaGuardado\(imageStore\.get\(n\.imgId\)\)/.test(salvar) && /extra\.img = imgIdx/.test(salvar), 'imagens dos nós selecionados embutidas (rec.imgs) p/ recriar exato');
  ok(/SS_DB\.putWorkflow\(rec\)/.test(salvar), 'mesma loja dos workflows (sobrevive a restart e entra no backup)');
  const imp = trecho('async function wfImportaImgs', '/* Salva SÓ os nós selecionados');
  ok(/mediaRecDeGuardado\(val\)/.test(imp) && /imageStore\.set\(nid/.test(imp), 'ao restaurar, imagens voltam como registros novos da loja');
  const cria = trecho('async function wfCria', 'function wfMontaBotoes');
  ok(/await wfImportaImgs\(t\)/.test(cria) && /opts\.imgId = imgIds\[extra\.img\]/.test(cria), 'Aplicar reconecta a imagem embutida ao nó');
  ok(/extNota/.test(cria) && /não foram restauradas/.test(cria), 'Aplicar avisa das ligações externas abertas');
  const ins = trecho('async function wfInsere', '/* Adiciona o grafo de um ARQUIVO');
  ok(/await wfImportaImgs\(t\)/.test(ins) && /svInserirGrafo\(nosData, linksData, t\.nome, \(t\.ext \|\| \[\]\)\.length\)/.test(ins), 'Adicionar idem (imagens + aviso de externas)');
  ok(/function svInserirGrafo\(nosData, linksData, nome, extAbertos\)/.test(html) && /ligação\(ões\) externas da seleção salva não foram restauradas/.test(html), 'status da inserção conta as externas não restauradas');
  ok(/w\.sel \? ' • seleção' : ''/.test(html), 'o card na biblioteca marca que é uma seleção');
  const over = trecho('async function wfUserOverwrite', 'async function wfUserDelete');
  ok(/delete rec\.sel; delete rec\.ext; delete rec\.imgs;/.test(over), 'Atualizar (grafo inteiro) não deixa sel/ext/imgs velhos pendurados');
  const inteiro = trecho('async function wfUsuarioSalvar(nome, desc)', 'async function wfUserOverwrite');
  ok(!/wfSelecTemplate/.test(inteiro), 'salvar o grafo inteiro NÃO passa pela seleção (comportamento intacto)');
}

process.exit(resumo() ? 0 : 1);
