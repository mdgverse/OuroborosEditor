/* Reprint (1.27.0): nó novo "imprimir e escanear" a partir das
   referências do MixedMedia (@a2can3). Confere o registro do nó, os
   parâmetros legíveis no painel da referência e — executando
   reprintRender — que cada controle muda a saída de verdade. */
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
const BTN = (key, label, action, button) => ({ type: 'button', key, label, action, button, def: '' });
const COL = (key, label, def) => ({ type: 'color', key, label, def });
const SEC = (key, label, tip, closed) => ({ type: 'sec', key, label, tip, closed: !!closed });

/* ---------- registro do nó ---------- */
const blocoNo = extrai("  reprintEffect: {\n    title: 'Reprint'", '  kernelFilter: {').replace(/^\s*reprintEffect:\s*/, '').replace(/,\s*$/, '');
const noDef = new Function('NUM', 'ENUM', 'BTN', 'COL', 'SEC', 'return (' + blocoNo + ')')(NUM, ENUM, BTN, COL, SEC);
ok(noDef.title === 'Reprint' && noDef.cat === 'style', 'nó Reprint registrado na categoria style (Wheel e Gallery leem NODE_TYPES)');
ok(JSON.stringify(noDef.inputs) === '["Image"]', 'uma entrada de imagem');
ok(html.includes('reprintEffect: (n, [a]) => {'), 'avaliador registrado (preview/export usam o mesmo caminho)');
const por = Object.fromEntries(noDef.params.filter(d => d.key).map(d => [d.key, d]));
for (const grupo of ['rpInks', 'rpSep', 'rpScreen', 'rpReg', 'rpPaper', 'rpScan']) ok(!!por[grupo], 'grupo presente: ' + grupo);
/* parâmetros legíveis no painel da referência, com os valores lidos */
const LIDOS = { ink1Amt: 100, ink2Amt: 100, ink3Amt: 100, ink4Amt: 100, density: 100, toneComp: 60, inkLimit: 90, grainClump: 50, misreg: 0.55, regRot: 0.06, regStretch: 0.12, inkSpread: 16 };
for (const [k, v] of Object.entries(LIDOS)) ok(por[k] && por[k].def === v, `parâmetro da referência: ${k} (padrão ${v})`);
ok(por.separation.def === 'tone' && por.separation.options.some(o => o[1] === 'Tone Split'), 'Separation = Tone Split (lido no painel)');
ok(por.screen.options.some(o => o[1] === 'Grain') && por.screen.options.some(o => o[1] === 'Dots'), 'Screen: Grain | Dots (lido no painel)');
ok(por.ink1.def === '#009fe3' && por.ink2.def === '#ed007f' && por.ink3.def === '#ffda00', 'tintas 1–3 = ciano/magenta/amarelo do painel');

/* ---------- processamento executado ---------- */
const P = new Function(extrai('/* REPRINT_PURO_INI */', '/* REPRINT_PURO_FIM */') +
  '\nreturn { reprintOpcoes, reprintSep, reprintRender };')();
const W = 48, H = 36;
function fonte() {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    d[i] = Math.round(x / (W - 1) * 255); d[i + 1] = Math.round(y / (H - 1) * 255); d[i + 2] = 128; d[i + 3] = 255;
  }
  return d;
}
const op = extra => P.reprintOpcoes({ ...(extra || {}) });
const render = extra => P.reprintRender(fonte(), W, H, op(extra));
const difere = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return s; };
const base = render();
ok(difere(base, fonte()) > 5000, 'a saída é uma reimpressão da fonte, não a fonte');
ok(JSON.stringify(render()) === JSON.stringify(base), 'determinístico (mesma Seed, mesma saída)');
ok(difere(render({ seed: 9 }), base) > 100, 'Seed muda grain/registro');
ok(difere(render({ mix: 0 }), fonte()) === 0, 'Mix 0 devolve a fonte intacta');
{
  const branco = new Uint8ClampedArray(W * H * 4).fill(255);
  const saida = P.reprintRender(branco, W, H, op());
  const px = (4 * W + 10) * 4;
  ok(Math.abs(saida[px] - 244) < 14 && Math.abs(saida[px + 2] - 228) < 16, 'branco vira papel (sem tinta, cor do papel)');
  const alpha = P.reprintRender(fonte(), W, H, op());
  let alfaOk = true;
  for (let i = 3; i < alpha.length; i += 4) if (alpha[i] !== 255) alfaOk = false;
  ok(alfaOk, 'alfa da fonte preservado');
}
const muda = (extra, nome) => ok(difere(render(extra), base) > 60, nome + ' altera a saída');
muda({ ink1Amt: 0 }, 'Ink 1 Amount');
muda({ ink4Amt: 0 }, 'Ink 4 Amount');
muda({ ink2: '#0040ff' }, 'cor da Ink 2');
muda({ separation: 'luminance' }, 'Separation Luminance');
muda({ separation: 'channel' }, 'Separation RGB Channels');
muda({ density: 40 }, 'Density');
muda({ toneComp: 0 }, 'Tone Compensation');
muda({ inkLimit: 20 }, 'Ink Limit');
muda({ screen: 'dots' }, 'Screen Dots');
muda({ grainClump: 100 }, 'Grain Clumping');
muda({ screen: 'dots', dotSize: 14 }, 'Dot Size');
muda({ misreg: 3 }, 'Misregistration');
muda({ regRot: 2 }, 'Rotation');
muda({ regStretch: 5 }, 'Stretch');
muda({ leadMargin: 'off' }, 'Lead Margin');
muda({ inkSpread: 100 }, 'Ink Spread (bleed)');
muda({ paper: '#d8c9a8' }, 'Paper Color');
muda({ paperGrain: 100 }, 'Paper Grain');
muda({ scanBlur: 100 }, 'Scanner Blur');
muda({ scanShade: 100 }, 'Uneven Light');
{
  const sepPreto = P.reprintSep(0, 0, 0, 'tone'), sepBranco = P.reprintSep(1, 1, 1, 'tone'), sepVerm = P.reprintSep(1, 0, 0, 'tone');
  ok(sepPreto[3] === 1 && sepBranco.every(v => v === 0), 'separação: preto = só tinta 4; branco = nenhuma');
  ok(sepVerm[0] < 0.01 && sepVerm[1] > 0.99 && sepVerm[2] > 0.99, 'vermelho puro = magenta + amarelo (CMYK)');
  const opRuim = P.reprintOpcoes({ density: 99999, misreg: -5, ink1: 'lixo', screen: 'x' });
  ok(opRuim.density === 2 && opRuim.misreg === 0 && opRuim.inks[0].cor.join() === '0,0.62,0.89' && opRuim.screen === 'grain',
    'valores inválidos/extremos são contidos nos defaults');
}

process.exit(resumo() ? 0 : 1);
