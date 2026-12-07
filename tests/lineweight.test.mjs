// Testes do nó LINEweight (1.37.0): lógica Stripeform de segmentos
// (dentro/fora da silhueta) pura extraída e executada + neutros.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let n = 0;
const ck = (l, c) => { n++; assert.ok(c, l); };

/* ---- extrai e executa a função pura real --------------------------- */
const i0 = html.indexOf('/* LW_PURO_INI */'), i1 = html.indexOf('/* LW_PURO_FIM */');
ck('marcadores LW_PURO presentes', i0 >= 0 && i1 > i0);
const F = new Function(html.slice(i0, i1) + '; return { lwFormaSegmentos };')().lwFormaSegmentos;
ck('função pura carregou', typeof F === 'function');

const N = 101;
const base = new Float32Array(N).fill(10);
const dentro = new Uint8Array(N);
for (let i = 40; i <= 60; i++) dentro[i] = 1;

/* 1. neutro: largura intacta em tudo */
const r0 = F(base, dentro, {});
ck('neutro devolve as larguras', r0.every((v, i) => v === 10));
/* 2. escala de dentro e de fora separadas */
const r1 = F(base, dentro, { inEsc: 3, outEsc: 0.5 });
ck('dentro x3', r1[50] === 30);
ck('fora x0.5', r1[10] === 5);
/* 3. taper: pontas do trecho de dentro em 0, meio cheio */
const r2 = F(base, dentro, { taper: 1 });
ck('taper na ponta esquerda', r2[40] === 0);
ck('taper cresce até o meio (ponta de espiga)', r2[50] > r2[45] && r2[45] > r2[41] && r2[50] < 10);
ck('taper na ponta direita', r2[60] === 0);
ck('taper não toca de fora', r2[10] === 10);
/* 4. padding encolhe o trecho (apaga perto das bordas) */
const r3 = F(base, dentro, { pad: 0.25 });
ck('padding corta a borda do trecho', r3[40] === 0 && r3[45] === 0);
ck('padding mantém o centro', r3[50] === 10);
/* 5. outset positivo expande a zona de dentro */
const r4 = F(base, dentro, { outsetS: 5, inEsc: 2, outEsc: 1 });
ck('outset expande o dentro', r4[35] === 20 && r4[34] === 10);
/* 6. outset negativo encolhe */
const r5 = F(base, dentro, { outsetS: -5, inEsc: 2, outEsc: 1 });
ck('outset negativo encolhe', r5[44] === 10 && r5[50] === 20);
/* 7. dash: liga/desliga alternado */
const r6 = F(base, dentro, { dashS: 10, gapS: 10 });
ck('dash ligado no início', r6[5] === 10);
ck('dash desligado no gap', r6[15] === 0);
ck('dash volta', r6[25] === 10);
/* 8. combinação: fora fino com dash + dentro com taper */
const r7 = F(base, dentro, { inEsc: 3, outEsc: 0.4, taper: 0.5, dashS: 20, gapS: 5 });
ck('combo fora fino', Math.abs(r7[2] - 4) < 1e-5);
ck('combo dentro forte no meio', r7[50] > 25 && r7[50] <= 30);

/* ---- integração estática --------------------------------------------- */
ck('param silhouette existe', /NUM\('silhouette', 'Silhouette threshold'/.test(html));
ck('param linha dentro', /NUM\('inWeight', 'Inside weight/.test(html));
ck('param linha fora', /NUM\('outWeight', 'Outside weight/.test(html));
ck('param taper', /NUM\('taper', 'End taper/.test(html));
ck('param segment padding', /NUM\('segPad', 'Segment padding/.test(html));
ck('param inset/outset', /NUM\('outset', 'Boundary inset \/ outset'/.test(html));
ck('param dash/gap', /NUM\('dash', 'Dash length'/.test(html) && /NUM\('gap', 'Dash gap'/.test(html));
ck('param estilo fino pontos', /ENUM\('thinStyle', 'Thin stripes'/.test(html) && /Dots \(pin matrix\)/.test(html));
ck('param field bend', /NUM\('bend', 'Field bend'/.test(html));
ck('renderer usa o núcleo', /lwFormaSegmentos\(larg, dentro/.test(html));
ck('caminho antigo preservado (novo === false)', /if \(!novo\) \{/.test(html));
ck('silhouette usa luminance com máscara', /dentro\[k\] = \(\(lum \* m\) < thr\)/.test(html));
ck('padrões neutros', /NUM\('inWeight', 'Inside weight \(%\)', 0, 400, 100\)/.test(html) && /NUM\('taper', 'End taper \(inside, %\)', 0, 100, 0\)/.test(html));
ck('shape legado inalterado', /NUM\('baseWeight', 'Base weight \(% of spacing\)', 0, 400, 100\)/.test(html) && /NUM\('waveAmp', 'Displacement \(% of spacing\)', 0, 200, 60\)/.test(html));
ck('runner intocado', /return fx7Canvas\(a, \(s, W2, H2\) => lwRender\(s, W2, H2, p, m \? fx7SrcCanvas\(m\) : null, bgCv\)\);/.test(html));
import { readFileSync as rfs2 } from 'node:fs';
ck('versão alinhada', html.includes("const APP_VERSION = '" + rfs2(new URL('../VERSION', import.meta.url), 'utf8').trim() + "';"));
console.log('lineweight.test.mjs: ' + n + ' checks OK');
