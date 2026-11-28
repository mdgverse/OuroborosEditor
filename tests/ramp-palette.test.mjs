/* Color Ramp ← socket Palette: a imagem ligada gera stops normais e
   editáveis. Geração automática só sem risco (stops padrão ou idênticos
   à última geração); editou → a imagem nova NÃO sobrescreve, o botão
   Extract regenera sob demanda. */
import fs from 'node:fs';
import { ok, resumo } from './kit.mjs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const trecho = (ini, fim) => {
  const a = html.indexOf(ini);
  const b = html.indexOf(fim, a + 1);
  if (a < 0 || b < 0) throw new Error('trecho não encontrado: ' + ini);
  return html.slice(a, b);
};
const puro = trecho('/* LUTPAL_PURO_INI */', '/* LUTPAL_PURO_FIM */');
const rampa = trecho('function rampaParadas', '/* ---- blend');
const proc = trecho('function rampaPalProcessa', 'function runRampa');

let commits = 0;
const F = new Function('document', 'readResult', 'rpCtx', 'rpDlgEl', 'setStatus', 'markDirty', 'requestRender', 'commit',
  'const RAMPA_MIN=2, RAMPA_MAX=32; const RAMPA_PADRAO=[{p:0,c:"#000000"},{p:1,c:"#ffffff"}];\n' +
  puro + '\n' + rampa + '\n' + proc +
  '\nreturn { rampaStopsDaImagem, rampaHashParadas, rampaParadas, rampaPalProcessa, rampaPalGerar, palRgbDeHsl, palHsl };');

function cenario(dadosImg) {
  const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {}, getImageData: () => ({ data: dadosImg }) }) }) };
  const read = () => ({ width: 120, height: 80 });
  return F(doc, read, null, null, () => {}, () => {}, () => {}, () => { commits++; });
}
const F0 = cenario(new Uint8ClampedArray(4));

function imagem(fn) {
  const W = 120, H = 80, d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d.set([...fn(x / W, y / H), 255], (y * W + x) * 4);
  return d;
}
const imgVermelha = imagem((x, y) => F0.palRgbDeHsl(4, 0.85, 0.2 + 0.6 * y));
const imgAzul = imagem((x, y) => F0.palRgbDeHsl(220, 0.8, 0.2 + 0.6 * x));
const novoNo = paradas => ({ params: { paradas, palStops: 6, palOrdem: 'lum' }, runtime: {}, ui: { info: { textContent: '' } } });

/* ---------- 1. extração pura: ordem, cobertura, determinismo ---------- */
{
  const st = F0.rampaStopsDaImagem(imgVermelha, 120, 80, 6, 'lum');
  const lum = c => { const m = /^#(..)(..)(..)$/.exec(c); return (0.2126 * parseInt(m[1], 16) + 0.7152 * parseInt(m[2], 16) + 0.0722 * parseInt(m[3], 16)) / 255; };
  ok(st.length === 6 && st[0].p === 0 && st[5].p === 1, 'stops de 0 a 1 na quantidade pedida');
  ok(st.every((s, i) => i === 0 || lum(s.c) >= lum(st[i - 1].c) - 0.01), 'Luminance: sombras → luzes em ordem');
  const arco = imagem((x, y) => F0.palRgbDeHsl(x * 270, 0.85, 0.3 + 0.4 * y));
  const hues = F0.rampaStopsDaImagem(arco, 120, 80, 6, 'hue').map(s => F0.palHsl(parseInt(s.c.slice(1, 3), 16), parseInt(s.c.slice(3, 5), 16), parseInt(s.c.slice(5, 7), 16))[0]);
  ok(hues.every((h, i) => i === 0 || h >= hues[i - 1] - 1), 'Hue: círculo cromático em ordem crescente', hues.map(h => Math.round(h)).join('/'));
  const pos = F0.rampaStopsDaImagem(arco, 120, 80, 6, 'pos').map(s => F0.palHsl(parseInt(s.c.slice(1, 3), 16), parseInt(s.c.slice(3, 5), 16), parseInt(s.c.slice(5, 7), 16))[0]);
  ok(pos[0] < 60 && pos[pos.length - 1] > 200, 'Image position: progressão esquerda→direita da imagem', pos.map(h => Math.round(h)).join('/'));
  const mono = imagem(x => { const v = Math.round(15 + 230 * x); return [v, v, v]; });
  const mst = F0.rampaStopsDaImagem(mono, 120, 80, 5, 'lum');
  ok(mst.length === 5 && lum(mst[0].c) < 0.2 && lum(mst[4].c) > 0.65, 'monocromática: cobre sombras, meios e luzes');
  const a = JSON.stringify(F0.rampaStopsDaImagem(arco, 120, 80, 8, 'pos'));
  ok(a === JSON.stringify(F0.rampaStopsDaImagem(arco, 120, 80, 8, 'pos')), 'determinístico: mesma imagem+config → mesmos stops');
  ok(F0.rampaStopsDaImagem(new Uint8ClampedArray(120 * 80 * 4), 120, 80, 6, 'lum').length === 0, 'imagem transparente → nenhum stop (sem crash)');
  for (const q of [2, 16]) ok(F0.rampaStopsDaImagem(arco, 120, 80, q, 'lum').length === q, 'Palette stops=' + q + ' respeitado');
}

/* ---------- 2. comportamento do socket (função real, canvas stub) ---------- */
{
  /* sem imagem: nada muda */
  let n = novoNo(undefined);
  cenario(imgVermelha).rampaPalProcessa(n, null);
  ok(n.params.paradas === undefined && /connect an image/.test(n.ui.info.textContent), 'socket vazio: stops manuais intactos e aviso no info');

  /* primeira conexão com stops padrão: gera sozinho */
  n = novoNo(undefined);
  const C = cenario(imgVermelha);
  C.rampaPalProcessa(n, { w: 120, h: 80 });
  const gerados = JSON.parse(n.params.paradas);
  ok(Array.isArray(gerados) && gerados.length === 6 && gerados[0].p === 0 && gerados[5].p === 1, 'primeira conexão: stops gerados da imagem');
  ok(n.params.palHash === C.rampaHashParadas(gerados), 'hash da geração gravado (p/ detectar edição)');
  const antes = n.params.paradas;
  C.rampaPalProcessa(n, { w: 120, h: 80 });
  ok(n.params.paradas === antes, 'mesma imagem de novo: idempotente, não regenera');

  /* usuário edita; a imagem muda → NÃO sobrescreve */
  const editados = gerados.map((s, i) => i === 2 ? { p: s.p, c: '#12ab34' } : s);
  n.params.paradas = JSON.stringify(editados);
  const C2 = cenario(imgAzul);
  C2.rampaPalProcessa(n, { w: 120, h: 80 });
  ok(JSON.parse(n.params.paradas)[2].c === '#12ab34' && /edited stops were kept/.test(n.ui.info.textContent), 'imagem mudou após edição manual: stops preservados + aviso');
  /* Extract sob demanda: aí sim regenera */
  commits = 0;
  C2.rampaPalGerar(n);
  const novos = JSON.parse(n.params.paradas);
  ok(novos.length === 6 && novos[2].c !== '#12ab34' && commits === 1, 'Extract regenera sob demanda (com commit p/ undo)');

  /* sem edição manual, trocar a imagem regenera sozinho */
  const C3 = cenario(imgVermelha);
  C3.rampaPalProcessa(n, { w: 120, h: 80 });
  ok(JSON.parse(n.params.paradas).map(s => s.c).join() !== novos.map(s => s.c).join(), 'sem edição: imagem nova regenera automaticamente');

  /* projeto legado com stops próprios + primeira conexão: não sobrescreve */
  n = novoNo(JSON.stringify([{ p: 0, c: '#101010' }, { p: 1, c: '#f0f0f0' }]));
  cenario(imgAzul).rampaPalProcessa(n, { w: 120, h: 80 });
  ok(JSON.parse(n.params.paradas)[0].c === '#101010', 'legado com stops manuais: primeira conexão NÃO apaga o trabalho');

  /* Extract sem imagem: avisa e não mexe */
  n = novoNo(undefined);
  let avisou = false;
  const C4 = F({ createElement: () => ({}) }, () => ({}), null, null, (m, e) => { if (e) avisou = true; }, () => {}, () => {}, () => {});
  C4.rampaPalGerar(n);
  ok(avisou && n.params.paradas === undefined, 'Extract sem imagem ligada: aviso, stops intactos');
}

/* ---------- 3. wiring no nó ---------- */
{
  const def = trecho('  rampa: {', '  fresnel: {');
  ok(/inputs: \['Fac', 'Palette'\]/.test(def), "socket novo rotulado 'Palette' (Fac continua o 1º — links antigos intactos)");
  ok(/NUM\('palStops', 'Palette stops', 2, 16, 6\)/.test(def), 'Palette stops: 2–16, padrão 6');
  ok(/ENUM\('palOrdem', 'Palette order', \[\['lum', 'Luminance'\], \['hue', 'Hue'\], \['pos', 'Image position'\]\], 'lum'\)/.test(def), 'Palette order: Luminance/Hue/Image position');
  ok(/action: 'rampaPalGerar'/.test(def) && /Extract stops from image/.test(def), 'botão Extract stops from image');
  ok(html.includes("p.action === 'rampaPalGerar'"), 'dispatch do botão ligado');
  ok(/rampa: \(n, ins\) => runRampa\(n, ins\)/.test(html) && /function runRampa\(n, \[a, pal\]\)/.test(html), 'RUN passa o 2º socket ao runner');
  const runner = trecho('function runRampa', 'function runFresnel');
  ok(runner.indexOf('rampaPalProcessa(n, pal)') < runner.indexOf('rampaTex(n)'), 'extração roda antes de montar a LUT (stops novos já valem neste frame)');
  ok(/const semEdicao = \(p\.palHash && p\.palHash === hashAtual\) \|\| hashAtual === rampaHashParadas\(rampaParadas\(null\)\)/.test(html), 'regra anti-sobrescrita: só auto-gera sem edição manual');
  ok(/rpCtx\.paradas = rampaParadas\(p\.paradas\)/.test(html), 'editor de rampa aberto acompanha os stops gerados');
  ok(/p\.paradas = JSON\.stringify\(stops/.test(html) && /commit\(\)/.test(trecho('function rampaPalGerar', 'function runRampa')), 'stops gerados viram params.paradas comuns (salvos no projeto, undo via commit)');
  ok(/Math\.min\(1, 144 \/ Math\.max/.test(trecho('function rampaPalProcessa', 'function rampaPalGerar')), 'extração na imagem reduzida (144 px) — sem travar a UI');
  ok(!/paradas = JSON\.stringify/.test(trecho('function runRampa', 'function runFresnel').replace('rampaPalProcessa(n, pal);', '')), 'runner não escreve stops fora do caminho guardado');
}

process.exit(resumo() ? 0 : 1);
