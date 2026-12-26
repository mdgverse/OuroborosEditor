import assert from 'node:assert/strict';
import vm from 'node:vm';
import {registryContext,html,slice} from './registry-kit.mjs';
const ctx=registryContext();vm.runInContext(slice('/* STICKER_PURE_START','/* STICKER_PURE_END */')+';this.st={stCutAlpha,stDistance,stFoldGeometry,stSelections};',ctx);
const {stCutAlpha,stDistance,stFoldGeometry,stSelections}=ctx.st;
const def=ctx.registry.stickerWorkshop;
assert.equal(def.title,'sticker');assert.equal(def.cat,'compose');assert.equal(def.inputs.length,1);
assert.deepEqual(Array.from(def.params.filter(p=>p.type==='sec'),p=>p.label),['Imagem','Forma','Material','Dobras','Rasgos','Luz']);
assert.equal(new Set(def.params.map(p=>p.key)).size,def.params.length);
const W=9,H=9,data=new Uint8ClampedArray(W*H*4).fill(255);
for(let y=2;y<=6;y++)for(let x=2;x<=6;x++){const j=(y*W+x)*4;data[j]=220;data[j+1]=10;data[j+2]=30;}
// A white interior mark is not edge-connected and must survive the key.
data.set([255,255,255,255],(4*W+4)*4);
const original=data.slice(),mask=stCutAlpha(data,W,H,18);assert.deepEqual(data,original);
assert.equal(mask[0],0);assert.equal(mask[4*W+4],1);assert.equal(mask[3*W+3],1);
const transparent=new Uint8ClampedArray(data.length);assert(stCutAlpha(transparent,W,H,0).every(v=>v===0));
const alpha=new Float32Array(W*H);alpha[4*W+4]=1;const d=stDistance(alpha,W,H);assert.equal(d[4*W+4],0);assert.equal(d[4*W+5],1);assert(Math.abs(d[5*W+5]-Math.SQRT2)<1e-5);
for(const corner of ['tr','tl','br','bl'])for(const fold of ['fold','tilt']){
 const f=stFoldGeometry([10,20,120,90],{corner,fold,foldSize:25,foldAngle:45,curvature:0});
 const transform=p=>[f.matrix[0]*p[0]+f.matrix[2]*p[1]+f.matrix[4],f.matrix[1]*p[0]+f.matrix[3]*p[1]+f.matrix[5]];
 for(const p of [f.a,f.z]){const q=transform(p);assert(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-8);}
 const tip=transform(f.c);assert(Math.hypot(tip[0]-f.tip[0],tip[1]-f.tip[1])<1e-8);
 if(fold==='fold'){const back=transform(tip);assert(Math.hypot(back[0]-f.c[0],back[1]-f.c[1])<1e-8);}
}
assert.equal(stSelections(null).length,0);assert.equal(stSelections([{mode:'replace',points:[[0,0],[1,0],[1,1]]}]).length,1);
assert.equal(stSelections([{points:[[NaN,1],[0,0],[1,1]]}]).length,0);
assert.match(html,/stickerWorkshop: \(n, \[a\]\) => stRun\(n, a\)/);
assert.match(html,/fxStudioRun\(a,/);assert.match(html,/stExportCanvas/);assert.match(html,/stParams\(raw\)/);
console.log('Sticker workshop: registry, six tabs, immutable connected-background cut, contour distance, four corners × two fold transforms, selection validation PASS');
