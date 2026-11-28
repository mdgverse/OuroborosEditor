/* Palette From Image turbinado (referência: extrator online de paleta):
   Mood (Balanced/Vibrant/Muted/Dark/Light), Colours, Values HEX/RGB/HSL,
   Photo on the card, cartão com toque-para-copiar, Copy list/CSS e
   Download PNG. Extração: median-cut ponderado pelo Mood + seleção com
   distância mínima OKLab (sem quase-duplicatas), determinística. */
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
const F = new Function(puro + '\nreturn { palExtrai, palHsl, palRgbDeHsl, palFormataCor, palListaCores, palCssCores, palPesoHumor, palDistOk, palHexDeRgb };')();

/* imagem sintética rica em gradientes (3 famílias, escuro→claro) */
function imagemRica() {
  const W = 140, H = 100, d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = y / (H - 1);
    let c;
    if (x < W * 0.45) c = F.palRgbDeHsl(8, 0.85, 0.12 + 0.75 * t);
    else if (x < W * 0.7) c = F.palRgbDeHsl(225, 0.75, 0.10 + 0.70 * t);
    else c = F.palRgbDeHsl(28, 0.28, 0.15 + 0.75 * t);
    d.set([...c, 255], (y * W + x) * 4);
  }
  return d;
}
const media = (cores, i) => cores.reduce((s, c) => s + F.palHsl(c.r, c.g, c.b)[i], 0) / Math.max(1, cores.length);

/* ---------- 1. Mood muda a extração de verdade ---------- */
{
  const d = imagemRica();
  const bal = F.palExtrai(d, 6, 'cluster', 'freq', 'balanced');
  const vib = F.palExtrai(d, 6, 'cluster', 'freq', 'vibrant');
  const mut = F.palExtrai(d, 6, 'cluster', 'freq', 'muted');
  const drk = F.palExtrai(d, 6, 'cluster', 'freq', 'dark');
  const lgt = F.palExtrai(d, 6, 'cluster', 'freq', 'light');
  ok(media(vib, 1) > media(bal, 1) && media(bal, 1) > media(mut, 1), 'Vibrant satura mais que Balanced, que satura mais que Muted', [media(vib, 1), media(bal, 1), media(mut, 1)].join('/'));
  ok(media(drk, 2) < media(bal, 2) - 0.08 && media(lgt, 2) > media(bal, 2) + 0.08, 'Dark escurece e Light clareia em relação ao Balanced', [media(drk, 2), media(bal, 2), media(lgt, 2)].join('/'));
  const hexes = m => F.palExtrai(d, 6, 'cluster', 'freq', m).map(c => F.palHexDeRgb(c.r, c.g, c.b)).join(',');
  ok(hexes('vibrant') !== hexes('muted') && hexes('dark') !== hexes('light'), 'cada Mood produz uma seleção distinta');
  ok(F.palPesoHumor(1, 0.5, 'vibrant') > F.palPesoHumor(0, 0.5, 'vibrant'), 'peso Vibrant favorece saturação');
  ok(F.palPesoHumor(0.5, 0, 'dark') > F.palPesoHumor(0.5, 1, 'dark') && F.palPesoHumor(0.5, 1, 'light') > F.palPesoHumor(0.5, 0, 'light'), 'pesos Dark/Light favorecem sombra/luz');
  ok(F.palPesoHumor(0.3, 0.7, 'balanced') === 1, 'Balanced é neutro (peso 1)');
}

/* ---------- 2. qualidade: sem quase-duplicatas, determinístico, contagem ---------- */
{
  const d = imagemRica();
  const cores = F.palExtrai(d, 6, 'cluster', 'hue', 'balanced');
  let minD = Infinity;
  for (let i = 0; i < cores.length; i++) for (let j = i + 1; j < cores.length; j++) minD = Math.min(minD, F.palDistOk(cores[i], cores[j]));
  ok(minD >= 0.03, 'cluster: nenhuma quase-duplicata (distância OKLab mínima ' + minD.toFixed(3) + ')');
  const a = JSON.stringify(F.palExtrai(d, 8, 'cluster', 'freq', 'vibrant'));
  const b = JSON.stringify(F.palExtrai(d, 8, 'cluster', 'freq', 'vibrant'));
  ok(a === b, 'extração determinística (mesma entrada+parâmetros → mesma paleta)');
  for (const q of [2, 6, 12]) ok(F.palExtrai(d, q, 'cluster', 'hue', 'balanced').length === q, 'Colours=' + q + ' devolve ' + q + ' cores');
  /* exact: quase-duplicatas de ruído não ocupam dois slots */
  const W = 60, H = 40, dd = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const c = i % 3 === 0 ? [30, 60, 200] : (i % 3 === 1 ? [198, 34, 26] : [201, 36, 29]);
    dd.set([...c, 255], i * 4);
  }
  const ex = F.palExtrai(dd, 4, 'exact', 'freq', 'balanced');
  ok(ex.length === 2, 'exact: vermelho e o seu quase-gêmeo viram um slot só', ex.map(c => F.palHexDeRgb(c.r, c.g, c.b)).join(' '));
  /* monocromática: continua válida e Dark ≠ Light */
  const mono = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = Math.round(20 + 220 * (y / H)); mono.set([v, v, v, 255], (y * W + x) * 4); }
  const mD = F.palExtrai(mono, 4, 'cluster', 'freq', 'dark'), mL = F.palExtrai(mono, 4, 'cluster', 'freq', 'light');
  ok(mD.length >= 2 && media(mD, 2) < media(mL, 2), 'imagem monocromática: Dark mais escuro que Light');
  ok(F.palExtrai(new Uint8ClampedArray(16), 4, 'cluster', 'hue', 'balanced').length === 0, 'imagem toda transparente → paleta vazia (sem crash)');
}

/* ---------- 3. formatos de valor / Copy list / Copy CSS ---------- */
{
  const c = { r: 198, g: 34, b: 26 };
  ok(F.palFormataCor(c, 'hex') === '#C6221A', 'HEX maiúsculo como na referência');
  ok(F.palFormataCor(c, 'rgb') === 'rgb(198, 34, 26)', 'RGB');
  ok(/^hsl\(3, 77%, 44%\)$/.test(F.palFormataCor(c, 'hsl')), 'HSL', F.palFormataCor(c, 'hsl'));
  const cores = [{ r: 255, g: 0, b: 0 }, { r: 0, g: 0, b: 255 }];
  ok(F.palListaCores(cores, 'hex') === '#FF0000\n#0000FF', 'Copy list: uma cor por linha no formato escolhido');
  const css = F.palCssCores(cores, 'hex');
  ok(css.startsWith(':root {') && css.includes('--color-1: #FF0000;') && css.includes('--color-2: #0000FF;'), 'Copy CSS: custom properties --color-N');
}

/* ---------- 4. nó: controles novos, compatibilidade preservada ---------- */
{
  const def = trecho("paletteFromImage: {", '  paletteRemap: {');
  ok(/NUM\('qtd', 'Colours', 2, 64, 6\)/.test(def), 'Colours: slider 2–64, padrão 6 (como na referência)');
  ok(/ENUM\('humor', 'Mood', \[\['balanced', 'Balanced'\], \['vibrant', 'Vibrant'\], \['muted', 'Muted'\], \['dark', 'Dark'\], \['light', 'Light'\]\], 'balanced'\)/.test(def), 'Mood: 5 presets, Balanced padrão (neutro)');
  ok(/ENUM\('formato', 'Values', \[\['hex', 'HEX'\], \['rgb', 'RGB'\], \['hsl', 'HSL'\]\], 'hex'\)/.test(def), 'Values: HEX/RGB/HSL, HEX padrão');
  ok(/ENUM\('foto', 'Photo on the card'/.test(def), 'Photo on the card: liga/desliga');
  ok(/\{ type: 'palcard', key: 'palcard'/.test(def), 'cartão (foto + amostras) no corpo do nó');
  ok(/action: 'palCopyList'/.test(def) && /action: 'palCopyCss'/.test(def) && /action: 'palCardPng'/.test(def), 'botões Copy list / Copy CSS / Download PNG');
  ok(/ENUM\('modo', 'Mode'/.test(def) && /ENUM\('ordem', 'Sort by'/.test(def) && /action: 'palExportGpl'/.test(def), 'controles antigos preservados (Mode, Sort by, .gpl)');
  ok(/outs: \['Palette'\]/.test(def) && /inputs: \['Image'\]/.test(def), 'sockets Image→Palette inalterados (compatibilidade)');
  ok(html.includes("else if (p.type === 'palcard') el = makePalCard(n);"), 'buildControls monta o cartão');
  ok(html.includes("p.action === 'palCopyList'") && html.includes("p.action === 'palCopyCss'") && html.includes("p.action === 'palCardPng'"), 'dispatch dos três botões novos');
  const runner = trecho('function runPaletteImgNode', 'function palCoresParaRemap');
  ok(/p\.humor/.test(runner) && /palChave !== chave/.test(runner), 'runner recalcula ao trocar o Mood (chave inclui humor)');
  ok(/palFotoCv = foto/.test(runner) && /palFotoSeq/.test(runner), 'runner guarda a foto do cartão');
  ok(/palTiraCanvas\(n\.runtime\.palCores, false\)/.test(runner), 'saída Palette continua a tira de sempre (Palette Remap lê igual)');
  ok(/if \(n\.ui && n\.ui\.palcard\) n\.ui\.palcard\(\);/.test(runner), 'runner atualiza o cartão ao extrair');
  const card = trecho('function makePalCard', '/* Controle da paleta do PCB');
  ok(/palCopiaTexto\(val, 'Colour copied: ' \+ val\)/.test(card), 'tocar numa amostra copia o valor no formato escolhido');
  ok(/tap a colour to copy it/.test(card) && /n\.params\.foto !== 'no'/.test(card), 'dica "tap a colour…" e foto respeitando o toggle');
  const png = trecho('function palCardCanvas', '/* Cópia p/ a área de transferência');
  ok(/n\.params\.foto !== 'no'/.test(png) && /palFormataCor\(cor, formato\)/.test(png) && /const W = 640/.test(png), 'PNG do cartão: 640px, foto conforme o toggle, valores no formato escolhido');
  ok(html.includes('function palCopiaReserva') && html.includes("document.execCommand('copy')"), 'cópia tem reserva p/ WebView do Android');
}

process.exit(resumo() ? 0 : 1);
