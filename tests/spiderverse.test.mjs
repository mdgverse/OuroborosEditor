/* SpiderVerse (1.39.0): painel (seções recolhidas) + núcleo puro real
   extraído (posterize, chroma, tinta, hachura, glitch, rabiscos) +
   benchmark de performance do pipeline. */
import fs from 'node:fs';
import { ok, resumo } from './kit.mjs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const extrai = (ini, fim) => {
  const a = html.indexOf(ini), b = html.indexOf(fim, a);
  if (a < 0 || b < 0 || b < a) throw new Error('trecho não encontrado: ' + ini);
  return html.slice(a, b);
};
const NUM = (key, label, min, max, def, step = 1) => ({ type: 'num', key, label, min, max, def, step });
const ENUM = (key, label, options, def) => ({ type: 'enum', key, label, options, def });
const COL = (key, label, def) => ({ type: 'color', key, label, def });
const SEC = (key, label, tip, closed) => ({ type: 'sec', key, label, tip, closed: !!closed });
const blocoNo = extrai("  spiderVerse: {\n    title: 'SpiderVerse'", '  /* PCB (1.20.0)').replace(/^\s*spiderVerse:\s*/, '').replace(/,\s*$/, '');
const noDef = new Function('NUM', 'ENUM', 'COL', 'SEC', 'return (' + blocoNo + ')')(NUM, ENUM, COL, SEC);
const defs = noDef.params.filter(d2 => d2.type !== 'sec');
const por = Object.fromEntries(defs.map(d2 => [d2.key, d2]));

console.log('SpiderVerse · painel');
ok(noDef.title === 'SpiderVerse' && noDef.cat === 'style' && JSON.stringify(noDef.inputs) === JSON.stringify(['Image']), 'nó SpiderVerse (style), socket Image');
const secs = noDef.params.filter(d2 => d2.type === 'sec');
ok(secs.length === 5 && secs.every(d2 => d2.closed === true), 'todas as 5 seções nascem RECOLHIDAS', secs.map(d2 => d2.label).join('/'));
ok(['Style', 'Halftone & Texture', 'Glitch & Chroma', 'Doodles', 'Output'].every(l => secs.map(d2 => d2.label).includes(l)), 'grupos: Style/Halftone & Texture/Glitch & Chroma/Doodles/Output');
ok(por.posterize.def === 5 && por.saturation.def === 140 && por.ink.def === 60, 'Color Levels 5 · Color Pop 140% · Ink 60%');
ok(por.halftone.def === 55 && por.dotSize.def === 7 && por.hatch.def === 45, 'Halftone 55% · Dot 7 · Hatch 45%');
ok(por.chroma.def === 8 && por.glitch.def === 35 && por.doodles.def === 30, 'Chroma 8 · Glitch 35% · Doodles 30%');
ok(por.variant.def === 0 && por.amount.def === 100, 'Style Variant 0 · Amount 100%');

const P = new Function(extrai('/* SVW_PURO_INI */', '/* SVW_PURO_FIM */') + '\nreturn { svProcessa, svFatias, svRabiscos, svHash };')();

function cena(w, h, fn) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, [r, g, b] = fn(x, y);
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
  }
  return d;
}
const W = 64, H = 64;
const base = { posterize: 5, saturation: 140, ink: 60, inkColor: '#101018', hatch: 45, hatchAngle: 45, grain: 0, chroma: 0, seed: 7, variant: 0, halftone: 55, dotSize: 7, glitch: 35, sliceHeight: 18, doodles: 30, doodleColor: '#FFFFFF', amount: 100 };

console.log('SpiderVerse · núcleo (imagem sintética real)');
/* posterize: poucos valores distintos por canal */
const grad = cena(W, H, x => [x * 4, x * 4, x * 4]);
const outGrad = P.svProcessa(grad, W, H, { ...base, ink: 0, hatch: 0, saturation: 100 });
const distintos = new Set();
for (let j = 0; j < outGrad.length; j += 4) distintos.add(outGrad[j]);
ok(distintos.size <= 5, 'Color Levels achata o gradiente em poucos tons', distintos.size + ' tons');
/* chroma: canal R desloca, G fica */
const faixa = cena(W, H, x => x < 32 ? [255, 0, 0] : [0, 0, 255]);
const semChroma = P.svProcessa(faixa, W, H, { ...base, ink: 0, hatch: 0, saturation: 100, posterize: 12 });
const comChroma = P.svProcessa(faixa, W, H, { ...base, ink: 0, hatch: 0, saturation: 100, posterize: 12, chroma: 40 });
const px = (d2, x, y) => { const i = (y * W + x) * 4; return [d2[i], d2[i + 1], d2[i + 2]]; };
ok(px(comChroma, 34, 32)[0] !== px(semChroma, 34, 32)[0] || px(comChroma, 30, 32)[2] !== px(semChroma, 30, 32)[2], 'Chromatic Split desloca R/B na fronteira');
/* tinta: borda vertical forte ganha contorno escuro */
const bordaImg = cena(W, H, x => x < 32 ? [240, 240, 240] : [30, 30, 30]);
const comTinta = P.svProcessa(bordaImg, W, H, { ...base, hatch: 0, saturation: 100 });
ok(px(comTinta, 32, 32)[0] < 90, 'Ink Outline escurece a borda forte', px(comTinta, 32, 32).join(','));
const semTinta = P.svProcessa(bordaImg, W, H, { ...base, ink: 0, hatch: 0, saturation: 100 });
ok(px(comTinta, 31, 32)[0] < px(semTinta, 31, 32)[0], 'Ink em 0 não desenha contorno (lado claro da borda)');
/* hachura: área escura lisa fica mais escura com hatch */
const sombra = cena(W, H, () => [60, 60, 60]);
const comHatch = P.svProcessa(sombra, W, H, { ...base, ink: 0, saturation: 100 });
let hatchMin = 255;
for (let j = 0; j < comHatch.length; j += 4) hatchMin = Math.min(hatchMin, comHatch[j]);
ok(hatchMin < 60, 'Hatch Lines escurece sombras (listras diagonais)', hatchMin + '<60');
/* glitch: fatias determinísticas; 0 desliga; variante muda */
const f1 = P.svFatias(256, { ...base, glitch: 100 }), f2 = P.svFatias(256, { ...base, glitch: 100 }), fV = P.svFatias(256, { ...base, glitch: 100, variant: 3 });
ok(JSON.stringify(f1) === JSON.stringify(f2) && f1.length >= 1, 'glitch determinístico por seed', f1.length + ' fatias');
ok(P.svFatias(256, { ...base, glitch: 0 }).length === 0, 'Glitch 0: nenhuma fatia (passada pulada)');
ok(JSON.stringify(f1) !== JSON.stringify(fV), 'Style Variant muda as fatias (nova "camada")');
/* rabiscos: só em borda forte, determinísticos, desligáveis */
const saidaG = {};
P.svProcessa(bordaImg, W, H, { ...base, grain: 0 }, saidaG);
const r1 = P.svRabiscos(W, H, saidaG.grade, saidaG.gw, saidaG.gh, saidaG.cel, base);
const r2 = P.svRabiscos(W, H, saidaG.grade, saidaG.gw, saidaG.gh, saidaG.cel, base);
ok(r1.length >= 1 && JSON.stringify(r1) === JSON.stringify(r2), 'rabiscos nascem nas bordas e são estáveis', r1.length);
ok(P.svRabiscos(W, H, saidaG.grade, saidaG.gw, saidaG.gh, saidaG.cel, { ...base, doodles: 0 }).length === 0, 'Doodles 0: nenhum rabisco');

/* benchmark: pipeline puro em 1024x1024 */
const BW = 1024, BH = 1024;
const foto = cena(BW, BH, (x, y) => [(x * 7 + y * 3) % 256, (x * 2 + y * 11) % 256, (x * 5 + y * 5) % 256]);
const t0 = Date.now();
P.svProcessa(foto, BW, BH, { ...base, grain: 15 }, {});
const dt = Date.now() - t0;
console.log('  benchmark svProcessa 1024x1024: ' + dt + 'ms');
ok(dt < 4000, 'pipeline rápido (1 passada, typed arrays)', dt + 'ms');

ok(/spiderVerse: \(n, \[a\]\) => \(a \? fx7Canvas/.test(html), 'RUN via fx7Canvas (preview/export iguais)');
ok(/'spiderverse spider verse comic/.test(html), 'kw p/ Wheel e Gallery');
process.exit(resumo() ? 0 : 1);
