/* Limpeza + performance (1.29.0): trava as otimizações com equivalência
   EXATA de saída e registra as conclusões da auditoria de código morto
   (nenhuma função/const/shader/CSS órfã no index.html). */
import fs from 'node:fs';
import { ok, resumo } from './kit.mjs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const extrai = (ini, fim) => {
  const a = html.indexOf(ini), b = html.indexOf(fim, a);
  if (a < 0 || b < 0 || b < a) throw new Error('trecho não encontrado: ' + ini);
  return html.slice(a, b);
};

/* ---------- worldSuaviza otimizado = referência ingênua, bit a bit ---------- */
{
  const P = new Function(extrai('/* WORLD_PURO_INI */', '/* WORLD_PURO_FIM */') + '\nreturn { worldSuaviza };')();
  const ingenua = (src, W, H, passes) => {
    let a = Float32Array.from(src), b = new Float32Array(src.length);
    for (let p = 0; p < passes; p++) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let s = 0, c = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          s += a[yy * W + xx]; c++;
        }
        b[y * W + x] = s / c;
      }
      [a, b] = [b, a];
    }
    return a;
  };
  for (const [W, H, passes] of [[64, 48, 5], [3, 3, 2], [17, 9, 3], [128, 128, 12]]) {
    const src = new Float32Array(W * H);
    for (let i = 0; i < src.length; i++) src[i] = ((i * 2654435761) >>> 0) / 4294967296;
    const a = P.worldSuaviza(src, W, H, passes), b = ingenua(src, W, H, passes);
    let igual = a.length === b.length;
    for (let i = 0; i < a.length && igual; i++) if (a[i] !== b[i]) igual = false;
    ok(igual, `worldSuaviza ${W}x${H} x${passes} idêntico ao original (interior rápido + bordas renormalizadas)`);
  }
}

/* ---------- Reprint: separação de um canal confere com a completa ---------- */
{
  const P = new Function(extrai('/* REPRINT_PURO_INI */', '/* REPRINT_PURO_FIM */') + '\nreturn { reprintSep, reprintRender, reprintOpcoes };')();
  for (const [r, g, b] of [[0.8, 0.2, 0.1], [0, 0, 0], [1, 1, 1], [0.3, 0.6, 0.9]])
    ok(P.reprintSep(r, g, b, 'tone').length === 4, 'reprintSep continua a API completa (testes/legibilidade)');
  const W = 32, H = 24, d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < d.length; i += 4) { d[i] = (i * 7) % 256; d[i + 1] = (i * 13) % 256; d[i + 2] = 128; d[i + 3] = 255; }
  const out = P.reprintRender(d, W, H, P.reprintOpcoes({}));
  let soma = 0;
  for (let i = 0; i < out.length; i += 97) soma += out[i];
  ok(soma === 4584, 'checksum do Reprint inalterado após a otimização sem alocações', soma);
}

/* ---------- markDirty: Glass só no conjunto sujo ---------- */
{
  const md = extrai('function markDirty(id) {', '\n}\n');
  ok(md.includes('refreshGlassNodes(seen);'), 'markDirty refresca o Glass só nos nós sujos (params/link Texture passam por ele)');
  ok(!md.includes('refreshGlassNodes();'), 'sem varredura de DOM do Glass a cada tick de slider');
  ok(html.includes('function refreshGlassNodes(soSujos)'), 'refreshGlassNodes aceita o conjunto (chamadas plenas continuam possíveis)');
}

/* ---------- auditoria: nada órfão para apagar ---------- */
{
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  const defs = new Set();
  for (const m of scripts.matchAll(/(?<!\()function\s+([A-Za-z_$][\w$]*)\s*\(/g)) defs.add(m[1]);   // IIFEs "(function x()" executam na hora
  const mortas = [...defs].filter(n => (scripts.match(new RegExp('\\b' + n + '\\b', 'g')) || []).length <= 1);
  ok(mortas.length === 0, 'nenhuma função declarada sem uso (abInit/startScreenInit são IIFEs)', mortas.join(','));
  ok(!/nalla/i.test(html), 'zero resíduo da assistente removida na 1.19.0');
  ok(!html.includes('console.log('), 'nenhum console.log de debug no produto');
}

process.exit(resumo() ? 0 : 1);
