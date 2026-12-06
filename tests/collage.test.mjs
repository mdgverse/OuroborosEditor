/* Collage (1.34.0) — do vídeo de referência (processo FÍSICO de colagem,
   sem interface de software: análise em docs/collage.md). Estágios:
   S0 original → S1 tiras verticais viradas alternadas → S2 faixas
   horizontais viradas sobre S1 (mosaico). Instant varre S0→S2. */
import fs from 'node:fs';
import { ok, resumo } from './kit.mjs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const trecho = (ini, fim) => {
  const a = html.indexOf(ini);
  const b = html.indexOf(fim, a + 1);
  if (a < 0 || b < 0) throw new Error('trecho não encontrado: ' + ini);
  return html.slice(a, b);
};
const puro = trecho('/* COL_PURO_INI */', '/* COL_PURO_FIM */');
const F = new Function(puro + '\nreturn { colAplica, colFases, colLimites, colSuaviza };')();

/* imagem 8×8: cada pixel codifica a própria posição (r=x*30, g=y*30) */
function grade() {
  const W = 8, H = 8, d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d.set([x * 30, y * 30, 0, 255], (y * W + x) * 4);
  return { d, W, H };
}
const px = (d, W, x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1]]; };

/* ---------- 1. fases do Instant ---------- */
{
  ok(F.colFases(0).a === 0 && F.colFases(0).b === 0, 'Instant 0: estado inicial (original)');
  ok(F.colFases(50).a === 1 && F.colFases(50).b === 0, 'Instant 50: só o estágio das tiras verticais');
  ok(F.colFases(100).a === 1 && F.colFases(100).b === 1, 'Instant 100: mosaico final completo');
  let mono = true, ant = -1;
  for (let t = 0; t <= 100; t += 5) { const f = F.colFases(t); const v = f.a + f.b; if (v < ant - 1e-9) mono = false; ant = v; }
  ok(mono, 'progressão monotônica (dá para varrer sem saltos para trás)');
  ok(Math.abs(F.colSuaviza(0.5) - 0.5) < 1e-9 && F.colSuaviza(-1) === 0 && F.colSuaviza(2) === 1, 'smoothstep limitado 0..1');
}

/* ---------- 2. estágios em pixels ---------- */
{
  const { d, W, H } = grade();
  const id = F.colAplica(d, W, H, { instant: 0, strips: 4, grout: 0, fundo: [255, 255, 255] });
  ok(Buffer.from(id).equals(Buffer.from(d)), 'Instant 0 devolve a imagem idêntica');
  /* estágio 1 (instant 50): tiras ímpares viradas na vertical */
  const s1 = F.colAplica(d, W, H, { instant: 50, strips: 4, grout: 0, fundo: [255, 255, 255] });
  ok(JSON.stringify(px(s1, W, 0, 1)) === JSON.stringify([0, 30]), 'S1: tira par intacta (x=0,y=1 ← x=0,y=1)');
  ok(JSON.stringify(px(s1, W, 2, 1)) === JSON.stringify([60, 180]), 'S1: tira ímpar virada (x=2,y=1 ← x=2,y=6)');
  ok(JSON.stringify(px(s1, W, 2, 6)) === JSON.stringify([60, 30]), 'S1: virada é espelho vertical dentro da tira');
  /* estágio 2 (instant 100): faixas ímpares viradas na horizontal sobre S1 */
  const s2 = F.colAplica(d, W, H, { instant: 100, strips: 4, grout: 0, fundo: [255, 255, 255] });
  ok(JSON.stringify(px(s2, W, 1, 2)) === JSON.stringify([180, 150]), 'S2: faixa ímpar virada (x=1,y=2 ← x=6,y=5: espelho horizontal + S1 da tira 6)');
  ok(JSON.stringify(px(s2, W, 0, 0)) === JSON.stringify([0, 0]), 'S2: canto par/par intacto');
  /* meio do caminho interpola (sem corte seco) */
  const meio = F.colAplica(d, W, H, { instant: 25, strips: 4, grout: 0, fundo: [255, 255, 255] });
  const v = px(meio, W, 2, 1);
  ok(v[1] > 30 && v[1] < 180, 'Instant 25: mistura suave entre original e S1', v.join(','));
  /* grout: fronteira de tira vira fundo no estágio correspondente */
  const g = F.colAplica(d, W, H, { instant: 100, strips: 4, grout: 40, fundo: [255, 255, 255] });
  ok(JSON.stringify(px(g, W, 2, 0)) === JSON.stringify([255, 255]), 'grout pinta a borda da tira com o fundo');
  const g0 = F.colAplica(d, W, H, { instant: 100, strips: 4, grout: 0, fundo: [255, 255, 255] });
  ok(JSON.stringify(px(g0, W, 2, 0)) !== JSON.stringify([255, 255]), 'grout 0: sem linhas de fundo');
  /* determinismo e limites */
  const a1 = F.colAplica(d, W, H, { instant: 100, strips: 8, grout: 10, fundo: [9, 9, 9] });
  const a2 = F.colAplica(d, W, H, { instant: 100, strips: 8, grout: 10, fundo: [9, 9, 9] });
  ok(Buffer.from(a1).equals(Buffer.from(a2)), 'determinístico (sem aleatoriedade)');
  const L = F.colLimites(240, 24);
  ok(L.length === 25 && L[0] === 0 && L[24] === 240 && L.every((v, i) => i === 0 || v >= L[i - 1]), 'fronteiras cobrem a imagem em ordem');
  ok(F.colAplica(new Uint8ClampedArray(4 * 4 * 4), 4, 4, { instant: 100, strips: 4, grout: 10, fundo: [0, 0, 0] }).length === 64, 'imagem transparente não quebra');
}

/* ---------- 3. nó: registro, grupos recolhidos, runner ---------- */
{
  const def = trecho('  collage: {', '  gamma: {');
  ok(/title: 'Collage', cat: 'style', inputs: \['Image'\]/.test(def), 'nó Collage (Style, entrada Image) no registro — Wheel e Gallery leem daqui');
  ok(/NUM\('instant', 'Instant', 0, 100, 100\)/.test(def), 'Instant 0–100, padrão 100 (resultado final do vídeo)');
  ok(/NUM\('posX', 'Position X', -100, 100, 0\)/.test(def) && /NUM\('posY', 'Position Y', -100, 100, 0\)/.test(def), 'Position X/Y −100..100, padrão 0 (pedido do usuário; não há UI no vídeo)');
  for (const sec of ['Instant / Timeline', 'Position', 'Appearance', 'Output']) {
    ok(new RegExp("SEC\\('colSec[A-Za-z]+', '" + sec + "'").test(def), 'grupo "' + sec + '" presente');
  }
  ok((def.match(/, true\)/g) || []).length >= 4, 'todos os grupos nascem RECOLHIDOS (SEC closed=true)');
  ok(/NUM\('strips', 'Strips', 4, 80, 32\)/.test(def) && /NUM\('grout', 'Grout \(%\)', 0, 40, 10\)/.test(def) && /COL\('fundo', 'Background', '#ffffff'\)/.test(def), 'Appearance: Strips, Grout, Background');
  ok(/NUM\('escala', 'Scale', 10, 400, 100\)/.test(def) && /NUM\('mix', 'Mix', 0, 100, 100\)/.test(def), 'Scale e Mix com padrões neutros');
  ok(html.includes('  collage: (n, [a]) => runCollage(n, a),'), 'RUN.collage ligado');
  const runner = trecho('function runCollage', 'function runRampa');
  ok(/colAplica\(img\.data, W, H/.test(runner) && /instant: Number\(p\.instant\)/.test(runner), 'runner aplica o núcleo com os parâmetros do nó');
  ok(/translate\(W \/ 2 \+ dx, H \/ 2 \+ dy\)/.test(runner) && /rg\.scale\(esc, esc\)/.test(runner), 'Position/Scale na composição final');
  ok(/rg\.globalAlpha = mix/.test(runner) && /if \(mix < 1\) rg\.drawImage\(srcCv/.test(runner), 'Mix mistura sobre o original');
}

process.exit(resumo() ? 0 : 1);
