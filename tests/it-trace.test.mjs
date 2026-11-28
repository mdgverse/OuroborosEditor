/* Interactive Tools · rastreio de conexão (1.30.0): clicar num socket
   destaca o caminho origem → destino. O núcleo itRastreia é executado
   sobre grafos de mentira (cadeia, ramificado, desconectado, ciclo) e a
   fiação no app é conferida — tudo restrito ao body.it-mode. */
import fs from 'node:fs';
import { ok, resumo } from './kit.mjs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const extrai = (ini, fim) => {
  const a = html.indexOf(ini), b = html.indexOf(fim, a);
  if (a < 0 || b < 0 || b < a) throw new Error('trecho não encontrado: ' + ini);
  return html.slice(a, b);
};
const P = new Function(extrai('/* IT2_PURO_INI */', '/* IT2_PURO_FIM */') + '\nreturn { itRastreia };')();
const L = (from, to, input = 0, out) => (out ? { from, to, input, out } : { from, to, input });

/* cadeia linear 1 → 2 → 3 → 4 */
{
  const links = [L(1, 2), L(2, 3), L(3, 4)];
  const rIn = P.itRastreia(links, 3, 'in', 0);
  ok(rIn.conectado && JSON.stringify(rIn.nos) === '[1,2,3,4]' && rIn.origem === 1 && rIn.destino === 4 && rIn.fios.length === 3,
    'socket de entrada no meio da cadeia: origem 1 → destino 4, 3 fios');
  const rOut = P.itRastreia(links, 2, 'out', 0);
  ok(JSON.stringify(rOut.nos) === '[1,2,3,4]', 'socket de saída: mesmo caminho completo');
  const rPonta = P.itRastreia(links, 1, 'in', 0);
  ok(!rPonta.conectado && JSON.stringify(rPonta.nos) === '[1,2,3,4]', 'entrada sem fio na fonte: conectado=false, mas o destino aparece');
}
/* ramificado: 1 → 2 → 3 e 2 → 4 → 5 */
{
  const links = [L(1, 2), L(2, 3), L(2, 4), L(4, 5)];
  const r = P.itRastreia(links, 2, 'out', 0);
  ok(JSON.stringify(r.nos) === '[1,2,3,4,5]' && r.fios.length === 4 && r.destino === 5, 'ramificação: todos os destinos entram no rastro');
  const rFolha = P.itRastreia(links, 5, 'in', 0);
  ok(JSON.stringify(rFolha.nos) === '[1,2,4,5]', 'folha de um ramo: só o caminho daquele ramo');
}
/* o socket clicado manda no primeiro passo */
{
  const links = [L(1, 3, 0), L(2, 3, 1), L(3, 4)];
  const r = P.itRastreia(links, 3, 'in', 1);
  ok(r.origem === 2 && JSON.stringify(r.fios.map(f => f.from)) === '[2,3]', 'entrada 2 do nó 3 rastreia a partir do nó 2, não da entrada principal');
  const links2 = [L(1, 2), L(1, 3, 0, 1)];
  const r2 = P.itRastreia(links2, 1, 'out', 1);
  ok(JSON.stringify(r2.nos) === '[1,3]', 'saída 1 (segunda saída) só segue o fio dela');
}
/* desconectado e ciclo */
{
  ok(!P.itRastreia([], 7, 'out', 0).conectado, 'sem nenhum link: conectado=false (aviso breve no app)');
  const ciclo = [L(1, 2), L(2, 1)];
  const r = P.itRastreia(ciclo, 1, 'out', 0);
  ok(r.conectado && r.nos.length <= 3, 'ciclo não trava o rastreio');
}

/* ---------- fiação no app (só Interactive Tools) ---------- */
ok(html.includes("itDefineTrace(n.id, 'in', +s.dataset.idx || 0);"), 'socket de entrada no painel rastreia ao clicar');
ok(html.includes("itDefineTrace(n.id, 'out', +s.dataset.idx || 0);   /* 1.30.0: rastreia E abre o painel de sempre */"),
  'socket de saída rastreia E mantém o painel de conexão de sempre');
ok(html.includes("itDefineTrace(id, 'out', 0); itAbrirConexao(id, 0, e.clientX, e.clientY);"), 'botão ● do fluxo também rastreia');
ok(html.includes('if (IT.trace) itAplicaTrace();   /* 1.30.0: edições no grafo atualizam o rastreio */'),
  'itFlowRender reaplica o rastreio após edições no grafo');
ok(html.includes("if (document.body.classList.contains('it-tracing') && typeof itAplicaTrace === 'function') itAplicaTrace();"),
  'drawLinks reaplica as classes dos fios após redesenhar (mover nó não apaga o rastro)');
ok(html.includes('if (IT.trace) itLimparTrace();   /* 1.30.0: rastreio é só do modo Interactive */'),
  'sair do Interactive Tools limpa o rastreio');
{
  const css = extrai('<style id="it-css">', '</style>');
  const regras = css.split('\n').filter(l => l.includes('trace'));
  ok(regras.length >= 6 && regras.every(l => l.includes('it-mode') || l.includes('.it-trace') || l.includes('@keyframes itTracePulse')),
    'todo o visual do rastreio está atrás de body.it-mode (outros modos intactos)');
  ok(css.includes('.it-flow-item.trace-on') && css.includes('path.link.trace-on') && css.includes('.socket.trace-src'),
    'destaque em itens do fluxo, fios, nós e sockets, com pulso no socket clicado');
  ok(css.includes('body.it-mode.it-tracing .it-flow-item{opacity:.38}'), 'o restante escurece durante o rastreio');
}
ok(html.includes("if (e.key === 'Escape' && IT.trace && !IT.conn && document.body.classList.contains('it-mode')) itLimparTrace();"),
  'Esc limpa o rastreio (sem brigar com o Esc do painel de conexão)');
ok(html.includes("if (e.target.closest('.socket, #itTraceInfo, #itConnPanel')) return;"),
  'clique fora limpa; clique em socket/barra/painel não');
ok(html.includes("'⚠ Socket sem conexão: '") && html.includes('}, 2600);'), 'socket vazio mostra aviso breve que some sozinho');
ok(html.includes("'⛓ ' + r.nos.map(titulo).join(' → ')"), 'barra do rastreio mostra a cadeia origem → destino por extenso');

process.exit(resumo() ? 0 : 1);
