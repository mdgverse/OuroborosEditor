/* Blob Tracker (1.6.0): detecção pura em imagens sintéticas (componentes
   conexos, Merge, filtro de tamanho relativo, Max Blobs, IDs estáveis) +
   o painel fiel aos screenshots de referência (Dasca "Blob Track"). */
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
const TXT = (key, label, def) => ({ type: 'text', key, label, def });
const BTN = (key, label, action, button) => ({ type: 'button', key, label, action, button, def: '' });
const blocoNo = extrai("  blobTracker: {\n    title: 'Blob Tracker'", '  glassStudio: {').replace(/^\s*blobTracker:\s*/, '').replace(/,\s*$/, '');
const noDef = new Function('NUM', 'ENUM', 'COL', 'SEC', 'TXT', 'BTN', 'return (' + blocoNo + ')')(NUM, ENUM, COL, SEC, TXT, BTN);
const defs = noDef.params.filter(d => d.type !== 'sec');
const por = Object.fromEntries(defs.map(d => [d.key, d]));

console.log('Blob Tracker · painel (screenshots de referência)');

ok(noDef.title === 'Blob Tracker' && JSON.stringify(noDef.inputs) === JSON.stringify(['Image']), 'nó Blob Tracker, socket Image');
ok(por.track.def === 'details' && por.track.options[0][0] === 'details', 'Track: Details (valor visível na referência)');
ok(por.sensitivity.def === 0.51 && por.softness.def === 0.8 && por.merge.def === 0.13, 'Sensitivity 0.51 · Softness 0.80 · Merge 0.13');
ok(por.minSize.def === 0.03 && por.maxSize.def === 0.35 && por.maxBlobs.def === 208, 'Min Size 0.030 · Max Size 0.35 · Max Blobs 208');
ok(por.fineTune.def === 'no', 'Fine Tune desligado por padrão');
ok(por.lineWidth.def === 1.5 && por.padding.def === 0.1 && por.colors.def === 'single' && por.color.def === '#FFFFFF',
  'Line Width 1.5 · Padding 0.10 · Colors Single · Color #FFFFFF');
ok(por.inside.def === 'original' && por.dimOutside.def === 0, 'Inside Original · Dim Outside 0.00');
ok(por.labels.def === 'yes' && por.text.def === 'id' && por.tagBg.def === 'no',
  'Labels ligado · Text ID · Tag Background desligado');
ok(por.connections.def === 'yes' && por.connect.def === 'chain' && por.line.def === 'solid' && por.lineOpacity.def === 0.6,
  'Connections ligado · Connect Chain · Line Solid · Line Opacity 0.60');
ok(por.labelColor.def === '#FFFFFF' && por.shapeColor.def === '#FFFFFF' && por.bgColor.def === '#000000'
  && por.lineColor.def === '#FFFFFF' && por.junctionColor.def === '#FFFFFF' && por.arrowColor.def === '#FFFFFF',
  'cores: Label/Shape/Line/Junction/Arrow #FFFFFF, Background #000000');
ok(noDef.params.filter(d => d.type === 'sec').length === 15, '15 seções (8 legadas + 7 PRO)');
const secsPro = noDef.params.filter(d => d.type === 'sec' && /^proSec/.test(d.key)).map(d => d.key);
ok(['proSecSpawn', 'proSecGeral', 'proSecShape', 'proSecLines', 'proSecData', 'proSecTransf', 'proSecPresets'].every(k => secsPro.includes(k)), 'seções PRO presentes (Spawn/General/Shape/Lines/Data/Transform/Presets)');

console.log('Blob Tracker · controles novos (2ª referência)');

ok(por.blendMode.def === 'normal' && por.opacity.def === 100, 'Blend Normal · Opacity 100');
ok(por.keyColor.def === '#FFFFFF' && por.keyThreshold.def === 0.445 && por.persistence.def === 0.93,
  'Key Color #FFFFFF · Threshold 0.445 · Persistence 0.93');
ok(por.debugMask.def === 'no' && por.randomPalette.def === 'yes' && por.boxColor.def === '#00E5FF' && por.paletteSet.def === 0,
  'Debug Mask off · Random Palette on · Box Color ciano · Palette Set 0');
ok(por.boxBlend.def === 'default' && por.boxThickness.def === 1.5 && por.boxOutlineOpacity.def === 1 && por.boxFillOpacity.def === 0.12,
  'Box Blend Default · Thickness 1.5 · Outline Opacity 1.00 · Fill Opacity 0.12');
ok(por.centerType && por.centerType.def === 'none' && por.centerSize.def === 3,
  'Center Type (modos nomeados; o "4" da referência não é verificável) · Center Size 3.0');
ok(por.captionPosition.def === 'above' && por.captionSize.def === 22 && por.captionBgOpacity.def === 0.45,
  'Caption Position Above · Caption Size 22 · Caption Background Opacity 0.45');
ok(!por.centerMark && !por.placement && !por.textSize, 'Center Mark/Placement/Text Size viraram Center Type/Caption Position/Caption Size (migração em createNode)');

console.log('Blob Tracker · detecção');

const puro = extrai('/* BLOB_PURO_INI */', '/* BLOB_PURO_FIM */');
const P = new Function(puro + '\nreturn { blobAnalisar, blobAtribuirIds, blobPaleta, blobProSinal, blobProFiltrar, blobProLigacoes, blobProDado, blobProJitter, blobProHash, blobProPresetLista, blobProPresetSalvar, blobProPresetPega, blobProPresetApaga, BLOB_PRO_KEYS };')();

function cena(w, h, retangulos, fundo = 0, frente = 255) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { d[i * 4] = fundo; d[i * 4 + 1] = fundo; d[i * 4 + 2] = fundo; d[i * 4 + 3] = 255; }
  for (const [x0, y0, x1, y1] of retangulos) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = (y * w + x) * 4; d[i] = frente; d[i + 1] = frente; d[i + 2] = frente;
  }
  return d;
}
const base = { sensitivity: 0.51, softness: 0, merge: 0, minSize: 0.001, maxSize: 1, maxBlobs: 208 };
const W = 100, H = 80;

const dois = P.blobAnalisar(cena(W, H, [[10, 10, 29, 29], [60, 40, 84, 64]]), W, H, base);
ok(dois.length === 2, 'detecta duas regiões distintas', dois.length);
ok(Math.abs(dois[0].cx - 19.5) < 1 && Math.abs(dois[0].frac - 400 / 8000) < 0.001, 'centróide e tamanho relativo (área ÷ quadro) corretos');
ok(dois.every(b => b.poly.length >= 8), 'cada blob tem contorno (polígono de borda)');

ok(P.blobAnalisar(cena(W, H, []), W, H, base).length === 0, 'quadro vazio: nenhum blob, sem erro');
ok(P.blobAnalisar(cena(W, H, [[10, 10, 29, 29]]), W, H, { ...base, minSize: 0.2 }).length === 0,
  'Min Size filtra região pequena demais');
ok(P.blobAnalisar(cena(W, H, [[10, 10, 69, 59]]), W, H, { ...base, maxSize: 0.35 }).length === 0
  && P.blobAnalisar(cena(W, H, [[10, 10, 69, 59]]), W, H, { ...base, maxSize: 1 }).length === 1,
  'Max Size filtra região grande demais (0,375 do quadro > 0,35)');
const muitos = P.blobAnalisar(cena(W, H, [[2, 2, 9, 9], [20, 2, 27, 9], [40, 2, 47, 9], [60, 2, 67, 9], [80, 2, 87, 9]]), W, H, { ...base, maxBlobs: 3 });
ok(muitos.length === 3, 'Max Blobs limita a quantidade exibida', muitos.length);
const juntos = P.blobAnalisar(cena(W, H, [[10, 10, 24, 24], [28, 10, 42, 24]]), W, H, { ...base, merge: 0 });
const unidos = P.blobAnalisar(cena(W, H, [[10, 10, 24, 24], [28, 10, 42, 24]]), W, H, { ...base, merge: 1 });
ok(juntos.length === 2 && unidos.length === 1, 'Merge une regiões próximas (0 separa, 1 une)', juntos.length + '/' + unidos.length);
ok(P.blobAnalisar(cena(W, H, [[10, 10, 29, 29]], 255, 30), W, H, base).length === 1,
  'fundo claro: detecta a região escura (polaridade automática)');
ok(P.blobAnalisar(cena(100, 80, [[10, 10, 29, 29]], 0, 200), W, H, { ...base, sensitivity: 0.05 }).length === 0,
  'Sensitivity baixa exige regiões muito claras (nada passa)');

console.log('Blob Tracker · IDs estáveis e fiação');

const q1 = P.blobAtribuirIds([], P.blobAnalisar(cena(W, H, [[10, 10, 29, 29], [60, 40, 84, 64]]), W, H, base), 1);
const q2 = P.blobAtribuirIds(q1.blobs, P.blobAnalisar(cena(W, H, [[12, 11, 31, 30], [60, 40, 84, 64]]), W, H, base), q1.proxId);
const idMovido = q2.blobs.find(b => Math.abs(b.cx - 21.5) < 2);
const idParado = q2.blobs.find(b => Math.abs(b.cx - 72) < 2);
ok(idMovido && idParado && idMovido.id === q1.blobs.find(b => Math.abs(b.cx - 19.5) < 1).id && idParado.id !== idMovido.id,
  'blob que se moveu 2px mantém o ID; o parado mantém o dele');
const q3 = P.blobAtribuirIds(q2.blobs, P.blobAnalisar(cena(W, H, [[60, 40, 84, 64], [5, 55, 15, 70]]), W, H, base), q2.proxId);
ok(q3.blobs.length === 2 && q3.blobs.find(b => Math.abs(b.cx - 72) < 2).id === idParado.id
  && q3.blobs.find(b => Math.abs(b.cx - 10) < 2).id >= q2.proxId,
  'blob que some não deixa overlay fantasma; blob novo ganha ID novo');

console.log('Blob Tracker · cor-chave, paleta e persistência');

const cenaBranca = cena(W, H, [[10, 10, 29, 29]]);
ok(P.blobAnalisar(cenaBranca, W, H, { ...base, keyColor: '#FFFFFF', keyThreshold: 0.445 }).length === 1,
  'Key Color branca: o quadrado branco passa na máscara por cor');
ok(P.blobAnalisar(cenaBranca, W, H, { ...base, keyColor: '#FF0000', keyThreshold: 0.2 }).length === 0,
  'Key Color vermelha (longe do branco): a máscara por cor bloqueia a detecção');
const mascSaida = {};
P.blobAnalisar(cenaBranca, W, H, { ...base, keyColor: '#FFFFFF', keyThreshold: 0.445 }, mascSaida);
ok(mascSaida.masc && mascSaida.masc[15 * W + 15] === 1 && mascSaida.masc[0] === 0,
  'Debug Mask expõe a máscara real: 1 dentro do blob, 0 fora');
const mascVermelha = {};
P.blobAnalisar(cenaBranca, W, H, { ...base, keyColor: '#FF0000', keyThreshold: 0.2 }, mascVermelha);
ok(mascVermelha.masc && mascVermelha.masc.every(v => v === 0), 'Key Color longe de tudo: máscara vazia, sem erro');

ok(P.blobPaleta(3, 0) === P.blobPaleta(3, 0) && P.blobPaleta(3, 0) !== P.blobPaleta(4, 0) && P.blobPaleta(3, 0) !== P.blobPaleta(3, 1),
  'Random Palette: mesma ID = mesma cor; ID ou Palette Set diferente muda a cor');

const some = P.blobAtribuirIds(q2.blobs, [], q2.proxId, W, H, 0.93);
ok(some.blobs.length === 2 && some.blobs.every(b => b.ghost), 'Persistence 0.93: trilhas sobrevivem ao sumiço (fantasmas)');
let vivos = some.blobs;
for (let f = 0; f < 20; f++) vivos = P.blobAtribuirIds(vivos, [], q2.proxId, W, H, 0.93).blobs;
ok(vivos.length === 0, 'Persistence: fantasmas expiram (nada fica para sempre)');
ok(P.blobAtribuirIds(q2.blobs, [], q2.proxId, W, H, 0).blobs.length === 0, 'Persistence 0: some no quadro seguinte');

console.log('Blob Tracker · subdivisão e Sensitivity (correção 1.9.0)');

function gradiente(w, h) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, v = x < 5 || x > 94 || y < 5 || y > 74 ? 0 : Math.round(60 + (x - 5) / 89 * 180);
    d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255;
  }
  return d;
}
const cenaGrad = gradiente(W, H);
const sensBase = P.blobAnalisar(cenaGrad, W, H, { ...base, maxSize: 0.35 });
const sensMax = P.blobAnalisar(cenaGrad, W, H, { ...base, sensitivity: 1, maxSize: 0.35 });
ok(sensBase.length >= 1, 'assunto grande com variação interna: ao menos uma região', sensBase.length);
ok(sensMax.length >= 3, 'Sensitivity máxima NÃO colapsa: subdivide o assunto em várias regiões', sensMax.length);
ok(sensMax.every(b => b.frac <= 0.36), 'após subdividir, nenhum blob estoura o Max Size', sensMax.map(b => b.frac.toFixed(2)).join(','));
const masc03 = {}, masc09 = {};
P.blobAnalisar(cenaGrad, W, H, { ...base, sensitivity: 0.3 }, masc03);
P.blobAnalisar(cenaGrad, W, H, { ...base, sensitivity: 0.9 }, masc09);
const conta = m => m.masc.reduce((a, v) => a + v, 0);
ok(conta(masc09) >= conta(masc03), 'máscara cresce monotonicamente com a Sensitivity (polaridade estável pela borda)', conta(masc03) + '->' + conta(masc09));
const uniforme = P.blobAnalisar(cena(W, H, [[5, 5, 94, 74]]), W, H, { ...base, maxSize: 0.35 });
ok(uniforme.length === 0, 'região uniforme gigante continua respeitando o Max Size (não subdivide sem variação)');

ok(/blobTracker: \(n, \[a\]\) => \(a \? fx7Canvas/.test(html), 'RUN usa o pipeline de canvas existente (fx7Canvas)');
ok(/rt\._blobPrev/.test(html) && /n\.runtime/.test(html), 'estado do tracking mora no runtime (nunca serializa)');


console.log('BlobTracker PRO · painel (screenshots)');
ok(por.proMode.def === 'pro' && por.proSpawnFrom.def === 'brightEdges', 'PRO ligado · Spawn From Bright + Edges');
ok(por.proBright.def === 0.58 && por.proEdge.def === 0.55 && por.proSens.def === 1 && por.proDark.def === 0.41, 'Bright 0.58 · Edge 0.55 · Sensitivity 1.00 · Dark 0.41');
ok(por.proDensity.def === 0.31 && por.proBoxScale.def === 1.74 && por.proBoxShape.def === 'square' && por.proBlock.def === 50, 'Density 0.31 · Box Scale 1.74 · Square · Block 50');
ok(por.proZoomBox.def === 92 && por.proZoomAmt.def === 4.1 && por.proStroke.def === 0.9, 'Zoomed Box 92 · Zoom Amount 4.1 · Stroke 0.9');
ok(por.proAcquire.def === '#A6FF00' && por.proLock.def === '#CFFF00' && por.proTag.def === '#FFFFFF' && por.proColorMode.def === 'twoTone', 'Acquire #A6FF00 · Lock #CFFF00 · Tag #FFFFFF · Two Tone');
ok(por.proLinkMode.def === 'grid' && por.proLineShape.def === 'curved' && por.proLineStyle.def === 'dashed', 'Link Grid · Curved · Dashed');
ok(por.proLineWidth.def === 1.6 && por.proLinksPer.def === 5 && por.proLinkReach.def === 2, 'Line Width 1.6 · Links Per Point 5 · Reach 2');
ok(por.proDataStyle.def === 'digitsMeter' && por.proDataChance.def === 0.4, 'Data Digits + Meter · Chance 0.40');
ok(por.proGamma.def === 1 && por.proContrast.def === 1 && por.proInvert.def === 'no' && por.proJitter.def === 0, 'Gamma 1 · Contrast 1 · Invert off · Jitter 0');
ok(por.proShowSource.def === 'yes' && por.proShowSpawn.def === 'no', 'Show Source on · Show Spawn off');
ok(por.proPresetSaveBtn.action === 'blobProSave' && por.proPresetApplyBtn.action === 'blobProApply' && por.proPresetDelBtn.action === 'blobProDel', 'Presets PRO ligados');

console.log('BlobTracker PRO · spawn (sinal real da imagem)');
const proBase = { proMode: 'pro', proSpawnFrom: 'brightEdges', proBright: 0.58, proEdge: 0.55, proSens: 1, proDark: 0.41, proGamma: 1, proContrast: 1, proInvert: 'no', proDensity: 1, proBlock: 50, minSize: 0.001, maxSize: 1, maxBlobs: 500, merge: 0, softness: 0 };
const flores = P.blobAnalisar(cena(W, H, [[10, 10, 29, 29], [60, 40, 84, 64]]), W, H, proBase);
ok(flores.length >= 2, 'PRO detecta as regiões claras sobre fundo escuro', flores.length);
function xadrez(w, h, c) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, v = ((x / c | 0) + (y / c | 0)) % 2 ? 150 : 110;
    d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255;
  }
  return d;
}
const soBordas = P.blobAnalisar(xadrez(W, H, 6), W, H, { ...proBase, proSpawnFrom: 'edges' });
const soBrilho = P.blobAnalisar(xadrez(W, H, 6), W, H, { ...proBase, proSpawnFrom: 'bright' });
ok(soBordas.length >= 4, 'Spawn From = Edges enxerga a textura (não é só brilho)', soBordas.length);
ok(soBrilho.length < soBordas.length, 'Spawn From = Bright não inventa as bordas', soBrilho.length + '/' + soBordas.length);
const mPro = {}, mProBaixa = {};
P.blobAnalisar(cena(W, H, [[10, 10, 29, 29]]), W, H, { ...proBase, proSens: 0.15 }, mProBaixa);
P.blobAnalisar(cena(W, H, [[10, 10, 29, 29]]), W, H, proBase, mPro);
const contaM = m => m.masc.reduce((a, v) => a + v, 0);
ok(contaM(mPro) >= contaM(mProBaixa) && contaM(mProBaixa) > 0, 'Spawn Sensitivity sobe a máscara sem colapsar em zero', contaM(mProBaixa) + '->' + contaM(mPro));
ok(mPro.masc[15 * W + 15] === 1 && mPro.masc[0] === 0, 'Show Spawn expõe a máscara real do spawn');
const sigEscuro = P.blobProSinal(cena(W, H, [[0, 0, 99, 79]], 0, 40), W, H, proBase);
const sigInv = P.blobProSinal(cena(W, H, [[0, 0, 99, 79]], 0, 40), W, H, { ...proBase, proInvert: 'yes' });
ok(sigInv[0] > sigEscuro[0], 'Invert muda o sinal de spawn');
const sigGama = P.blobProSinal(cena(W, H, [[0, 0, 99, 79]], 0, 90), W, H, { ...proBase, proGamma: 0.4, proSpawnFrom: 'bright' });
const sigGama2 = P.blobProSinal(cena(W, H, [[0, 0, 99, 79]], 0, 90), W, H, { ...proBase, proGamma: 2.5, proSpawnFrom: 'bright' });
ok(sigGama[0] > sigGama2[0], 'Gamma muda o sinal de spawn');

console.log('BlobTracker PRO · densidade, blocos, links, dados, jitter, presets');
const fake = Array.from({ length: 20 }, (_, i) => ({ x0: i * 10, y0: 0, x1: i * 10 + 5, y1: 5, cx: i * 10, cy: 2, area: 100 - i, frac: 0.01, poly: [] }));
ok(P.blobProFiltrar(fake, { proDensity: 0.02, proBlock: 50 }, 400, 400).length === 10, 'Point Density limita o total emitido (0.02 -> teto 10)');
ok(P.blobProFiltrar(fake, { proDensity: 1, proBlock: 50 }, 400, 400).length === 20, 'Point Density 1 mantém tudo');
const grande = [{ x0: 0, y0: 0, x1: 199, y1: 199, cx: 100, cy: 100, area: 40000, frac: 0.25, poly: [] }];
ok(P.blobProFiltrar(grande, { proDensity: 1, proBlock: 50 }, 400, 400).length >= 9, 'Block Size divide região grande em células');
const grade = [0, 1, 2, 3].map(i => ({ id: i + 1, cx: (i % 2) * 10, cy: (i / 2 | 0) * 10 }));
ok(P.blobProLigacoes(grade, { proLinkMode: 'grid', proLinksPer: 1, proLinkReach: 2 }).length === 2, 'Links Per Point = 1 limita o grau');
ok(P.blobProLigacoes(grade, { proLinkMode: 'grid', proLinksPer: 5, proLinkReach: 2 }).length >= 4, 'Links Per Point = 5 liga a vizinhança');
ok(P.blobProLigacoes(grade, { proLinkMode: 'chain', proLinksPer: 5, proLinkReach: 2 }).length === 3, 'Chain liga na ordem dos IDs');
ok(P.blobProLigacoes(grade, { proLinkMode: 'none' }).length === 0, 'Link Mode None: sem linhas');
const d7a = P.blobProDado(7);
ok(d7a.digitos === P.blobProDado(7).digitos && d7a.medidor >= 0 && d7a.medidor < 1, 'dados estáveis por ID');
ok(JSON.stringify(P.blobProJitter(5, 0, 40)) === '[0,0]', 'Signal Jitter 0 é neutro');
ok(JSON.stringify(P.blobProJitter(5, 0.6, 40)) === JSON.stringify(P.blobProJitter(5, 0.6, 40)), 'jitter determinístico por ID');
let listaP = P.blobProPresetSalvar([], 'Meu look', { proBright: 0.7, proSens: 0.5, lixo: 1 });
ok(listaP.length === 1 && listaP[0].params.proBright === 0.7 && !('lixo' in listaP[0].params), 'preset salva só as chaves PRO');
ok(P.blobProPresetPega(listaP, 'Meu look').params.proSens === 0.5, 'preset aplicado pelo nome');
listaP = P.blobProPresetApaga(listaP, 'Meu look');
ok(listaP.length === 0 && P.blobProPresetLista('nao-json').length === 0, 'preset apagado; JSON inválido não quebra');
ok(P.BLOB_PRO_KEYS.includes('proSens') && P.BLOB_PRO_KEYS.length >= 30, 'conjunto de chaves PRO do preset');
const qq1 = P.blobAtribuirIds([], P.blobAnalisar(cena(W, H, [[10, 10, 29, 29]]), W, H, base), 1);
const qq2 = P.blobAtribuirIds(qq1.blobs, P.blobAnalisar(cena(W, H, [[11, 10, 30, 29]]), W, H, base), qq1.proxId);
ok(qq1.blobs.every(b => b.novo), 'quadro novo: tudo Acquire');
ok(qq2.blobs.length === 1 && qq2.blobs[0].novo === false, 'região casada vira Lock (Two Tone)');
ok(/params\.proMode = 'legacy'/.test(html), 'projeto antigo migra para Legacy');
ok(/proShowSpawn === 'yes'/.test(html) && /blobProOverlay\(srcCanvas/.test(html), 'Show Spawn e overlay PRO ligados no render');
ok(/blobProSave/.test(html) && /localStorage/.test(html), 'ações de preset ligadas (localStorage)');

process.exit(resumo() ? 0 : 1);
