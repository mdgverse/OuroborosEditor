/* Band Machine aprimorado (1.28.0) a partir das referências do produto
   original (painel legível no material oficial da Synkit e página do
   produto): Spacing separado do Size, Angle negativo, padrão Dither e
   Color mode (bandas por cor). Tudo ADITIVO: parâmetros antigos,
   padrões e defaults intactos — projeto salvo antes abre idêntico
   (spacing 0 e colorMode tone são os neutros do shader). */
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

const blocoNo = extrai("  bandMachine: {\n    title: 'Machine'", '  nodeMachine: {').replace(/^\s*bandMachine:\s*/, '').replace(/,\s*$/, '');
const noDef = new Function('NUM', 'ENUM', 'COL', 'MACHINE_KIND_OPTS', 'BAND_PRESET_OPTS', 'BAND_CURVE_PAT_OPTS',
  'return (' + blocoNo + ')')(NUM, ENUM, COL, [['band', 'Band']], [['custom', 'Custom']], []);
const por = Object.fromEntries(noDef.params.filter(d => d.key).map(d => [d.key, d]));

/* ---------- o que a referência mostra e foi portado ---------- */
ok(por.spacing && por.spacing.label === 'Spacing' && por.spacing.min === 0 && por.spacing.max === 64,
  'Spacing existe (no painel da referência: "Spacing 6 px", separado do Size)');
ok(por.spacing.def === 0, 'Spacing padrão 0 = pitch igual ao tamanho (projetos antigos idênticos)');
ok(por.scale.def === 14 && por.scale.label === 'Pattern size', 'Pattern size (o "Size" da referência) intocado');
ok(por.angle.min === -180 && por.angle.max === 180 && por.angle.def === 34,
  'Angle agora aceita negativos (referência mostra −45°) sem mudar o padrão 34');
ok(por.colorMode && por.colorMode.def === 'tone' && por.colorMode.options.some(o => o[0] === 'color'),
  'Band source: Brightness (antigo) ou Color bands — o "color mode" da página do produto');
ok(por.pattern.options.some(o => o[0] === 'dither'), 'padrão Dither (a referência cita "lines, dots, dither and triangles")');
ok(por.bandPat0.options.some(o => o[0] === 'dither') && por.bandPat3.options.some(o => o[0] === 'dither'), 'Dither também por banda');
{
  const ids = new Function(extrai('const BAND_PAT_ID = {', '};') + '}; return BAND_PAT_ID;')();
  ok(ids.dither === 18 && ids.dots === 1 && ids.solid === 6 && ids.outline === 17, 'BAND_PAT_ID: dither=18, ids antigos intactos');
}

/* ---------- legado preservado ---------- */
for (const k of ['kind', 'preset', 'intensity', 'contrast', 'gamma', 'invert', 'stops', 'patternMode', 'smooth', 'minWidth',
  'pattern', 'bandPat0', 'bandPat1', 'bandPat2', 'bandPat3', 'slices', 'patternWidth', 'minSize', 'angleStep',
  'misreg', 'texture', 'ragged', 'grain', 'shading', 'c0', 'c1', 'c2', 'c3', 'c4', 'ink', 'paperTransp'])
  ok(!!por[k], 'parâmetro antigo preservado: ' + k);
ok(por.contrast.def === 115 && por.minWidth.def === 25 && por.smooth.def === 35 && por.stops.def === 4,
  'defaults antigos intactos (Contrast 115, Min width 25 e Smooth 35 na escala do editor)');

/* ---------- shader e avaliador ---------- */
{
  const shader = extrai('  bandMachine: `', '`,\n\n  // Array Machine');
  ok(shader.includes('uniform float uSpacing, uColorMode;'), 'shader declara uSpacing/uColorMode');
  ok(shader.includes('float pitch = max(uScale + uSpacing, 1.0);'), 'Spacing aumenta o pitch da célula');
  ok(shader.includes('(fract(cell) - 0.5) * (pitch / max(uScale, 1.0)) + 0.5'), 'o elemento mantém o Size e sobra papel entre eles');
  ok(shader.includes('max(uScale + uSpacing, 1.0) * ((kind > 13.5'), 'Spacing também vale nos padrões vetoriais');
  ok(shader.includes('if (uColorMode > 0.5)') && shader.includes('float hue ='), 'Color mode seleciona a banda pelo matiz');
  ok(shader.includes('if (kind > 17.5)') && shader.includes('v = hash(cell.x * 7.13 + seedOff, cell.y * 3.71);'), 'Dither = limiar por célula no shader');
  const aval = extrai('  bandMachine: (n, [a]) => {', '  nodeMachine: (n, [a]) => {');
  ok(aval.includes('uSpacing: p.spacing || 0'), 'avaliador passa uSpacing (0 em projeto antigo sem a chave)');
  ok(aval.includes("uColorMode: p.colorMode === 'color' ? 1 : 0"), 'avaliador passa uColorMode (tone em projeto antigo)');
  ok(!aval.includes('uSpacing: p.spacing /') && shader.includes('uSlice'), 'nada do caminho antigo foi removido do avaliador');
}
ok(html.includes('function applyBandPreset(n)') && html.includes('function bandAplicaVis(raiz, params)'),
  'presets e visibilidade por banda continuam funcionando');

process.exit(resumo() ? 0 : 1);
