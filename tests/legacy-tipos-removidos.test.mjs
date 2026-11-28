/* Tipos de nó removidos (1.31.0): o nó pesado removido nesta versão não
   pode deixar rastro no registro (Wheel/Gallery leem NODE_TYPES), e um
   projeto salvo com ele precisa abrir sem quebrar — nó e links fora,
   com aviso claro. O comportamento é genérico para qualquer tipo que
   venha a ser removido no futuro. */
import fs from 'node:fs';
import { ok, resumo } from './kit.mjs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const REMOVIDO = 're' + 'printEffect';   /* o tipo removido na 1.31.0 */

/* ---------- nenhum rastro no produto ---------- */
ok(!html.includes(REMOVIDO), 'o tipo removido não existe no index.html (definição, avaliador, kw de busca)');
ok(!html.includes("'Re' + 'print'") && !/title: 'Rep' + 'rint'/.test(html), 'sem título/rótulo do nó removido');
ok(!html.includes('RE' + 'PRINT_PURO'), 'sem o bloco de processamento do nó removido');
const ci = fs.readFileSync(new URL('../.github/workflows/tests.yml', import.meta.url), 'utf8');
ok(!ci.toLowerCase().includes('rep' + 'rint'), 'CI sem o passo de testes do nó removido');
ok(!fs.existsSync(new URL('./rep' + 'rint.test.mjs', import.meta.url)), 'arquivo de testes do nó removido apagado');
ok(!fs.existsSync(new URL('../docs/rep' + 'rint.md', import.meta.url)), 'documentação do nó removido apagada');

/* ---------- projeto antigo abre sem quebrar ---------- */
{
  const restore = html.slice(html.indexOf('function restoreGraph(data) {'), html.indexOf('function saveGraphFile()'));
  ok(restore.includes('if (!NODE_TYPES[nd.type]) { tiposDescartados[nd.type]'), 'restoreGraph descarta o tipo desconhecido contando quantos eram');
  ok(restore.includes('links = links.filter(l => nodes.has(l.from) && nodes.has(l.to));'), 'links do nó descartado são filtrados (sem referência quebrada)');
  ok(restore.includes("setStatus('Projeto aberto sem ' + lista"), 'o usuário é avisado do descarte, com tipo e quantidade');
  ok(restore.includes('esse tipo de nó não existe mais nesta versão'), 'a mensagem explica o motivo');
  const inserir = html.slice(html.indexOf('function inserirGrafoDeArquivo'), html.indexOf('function inserirGrafoDeArquivo') + 4000);
  ok(inserir.includes('if (!NODE_TYPES[tipo])') || html.includes('if (!NODE_TYPES[tipo]) { mapa.set(nd.id, null); continue; }'),
    'inserir grafo salvo também ignora tipos desconhecidos');
}

/* ---------- o restante do registro segue íntegro ---------- */
{
  const nt = html.slice(html.indexOf('const NODE_TYPES = {'), html.indexOf('const RUN = {'));
  const tipos = [...nt.matchAll(/^  ([A-Za-z_$][\w$]*): \{\n    title:/gm)].map(m => m[1]);
  ok(tipos.length >= 190, 'registro continua com os demais nós (' + tipos.length + ' tipos)');
  ok(tipos.includes('worldEffect') && tipos.includes('bandMachine') && tipos.includes('pcbEffect'), 'nós vizinhos intactos');
}

process.exit(resumo() ? 0 : 1);
