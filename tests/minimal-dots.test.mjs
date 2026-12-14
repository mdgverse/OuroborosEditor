import fs from 'node:fs';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const cut = (a,b) => html.slice(html.indexOf(a), html.indexOf(b,html.indexOf(a)));
const core = cut('/* MD_PURE_START */', '/* MD_PURE_END */');
const {mdGeometry,mdGrid,mdPaper} = new Function(core+'; return {mdGeometry,mdGrid,mdPaper}')();
let checks=0;
const test=(name,fn)=>{fn(); checks++; console.log('✓ '+name);};
const constructors={
 NUM:(key,label,min,max,def,step=1)=>({type:'num',key,label,min,max,def,step}),
 ENUM:(key,label,options,def)=>({type:'enum',key,label,options,def}),
 COL:(key,label,def)=>({type:'color',key,label,def}),
 SEC:(key,label,tip,closed)=>({type:'sec',key,label,tip,closed})
};
const def=new Function(...Object.keys(constructors),'return ({'+cut('  minimalDots: {', '  spiderVerse: {')+'}).minimalDots')(...Object.values(constructors));
const defaults=Object.fromEntries(def.params.filter(p=>p.type!=='sec').map(p=>[p.key,p.def]));
const p={...defaults,contrast:100,grain:0};
const image=(w,h,f)=>{
 const d=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=f(x,y);d.set(v,(y*w+x)*4);}
 return d;
};
const tones=new Uint8ClampedArray([0,0,0,255,64,64,64,255,128,128,128,255,192,192,192,255,255,255,255,255]);
test('style node, Image socket, searchable metadata',()=>{assert.equal(def.cat,'style');assert.deepEqual(def.inputs,['Image']);assert.match(def.kw,/circle grid/);});
test('actual Wheel category and search functions discover Minimal Dots',()=>{
 const NODE_TYPES={minimalDots:def}, CATS={style:{label:'Style'}};
 const addContar=new Function('NODE_TYPES','addIndisponivel',cut('function addContar(cat)', 'function posicionaAddMenu(')+';return addContar;')(NODE_TYPES,()=>false);
 const buscaCasa=new Function('CATS',cut('function buscaCasa(', 'function renderAddList(')+';return buscaCasa;')(CATS);
 assert.equal(addContar('style'),1);
 for(const q of ['Minimal Dots','riso','circle grid'])assert(buscaCasa(q,'minimalDots',def,'style'));
});
test('all four groups collapsed by default',()=>{const s=def.params.filter(p=>p.type==='sec');assert.equal(s.length,4);assert(s.every(p=>p.closed));});
test('every parameter survives standard JSON serialization with connections',()=>{const n={type:'minimalDots',params:defaults,inputs:[{node:8,out:0}]};assert.deepEqual(JSON.parse(JSON.stringify(n)),n);});
test('RUN uses shared working/export canvas path and null guard',()=>{assert.match(html,/minimalDots: \(n, \[a\]\) => \(a \? fx7Canvas\(a, \(s, W, H\) => mdRender\(s, W, H, n.params\)\) : null\)/);});
test('single-tone dark to large, light to small',()=>{const d=mdGeometry(tones,5,1,{...p,colorMode:'single'});for(let i=4;i<d.length;i+=4)assert(d[i+2]<d[i-2]);});
test('invert reverses mapping',()=>{const d=mdGeometry(tones,5,1,{...p,colorMode:'single',invert:'yes'});assert(d[2]<d[18]);});
test('two-tone uses primary in shadows and secondary in highlights',()=>{const d=mdGeometry(tones,5,1,p);assert.equal(d[3],0);assert.equal(d[19],1);assert(d[18]>d[14]);});
test('disable secondary equals single-tone',()=>{assert.deepEqual(mdGeometry(tones,5,1,{...p,secondary:'no'}),mdGeometry(tones,5,1,{...p,colorMode:'single'}));});
test('size clamps, including reversed min/max, never overlap',()=>{const d=mdGeometry(tones,5,1,{...p,sizeMin:80,sizeMax:20});for(let i=2;i<d.length;i+=4)assert(d[i]>=.19&&d[i]<=.81);});
test('gamma, contrast and threshold each affect geometry',()=>{for(const change of [{gamma:2},{contrast:200},{highlight:80}])assert.notDeepEqual(mdGeometry(tones,5,1,p),mdGeometry(tones,5,1,{...p,...change}));});
test('transparent cells are empty regardless of hidden RGB',()=>{const d=mdGeometry(new Uint8ClampedArray(16),2,2,p);assert.equal(d[2],0);assert.equal(d[14],0);});
test('fine grid contains more dots than coarse',()=>{const a=mdGrid(1000,800,{dotSize:40}),b=mdGrid(1000,800,{dotSize:5});assert(a[0]*a[1]<b[0]*b[1]);});
test('grid and geometry invariant under resolution scaling',()=>{assert.deepEqual(mdGrid(600,900,p),mdGrid(2400,3600,p));const [c,r]=mdGrid(600,900,p);const d=mdGeometry(image(c,r,()=>[80,80,80,255]),c,r,p);assert(Math.abs(d[4]-d[0]-1/c)<1e-6);assert(Math.abs(d[c*4+1]-d[1]-1/r)<1e-6);});
test('extreme aspect ratio geometry bounded',()=>{const [c,r]=mdGrid(32768,256,{dotSize:2});assert(c*r<=160000);});
test('paper tile deterministic, nonuniform, opaque',()=>{const a=mdPaper();assert.deepEqual(a,mdPaper());assert(new Set(a).size>100);for(let i=3;i<a.length;i+=4)assert.equal(a[i],255);});
for(const [name,fn] of Object.entries({
 portrait:(x,y)=>Math.hypot((x-32)/18,(y-28)/25)<1?80+x:240,
 figure:(x,y)=>(Math.abs(x-32)<8&&y>20)||Math.hypot(x-32,y-14)<9?30:225,
 highContrast:(x,y)=>x<32?0:255,
 lowContrast:(x,y)=>110+x/4+y/8
}))test(name+' synthetic image drives dots, repeatably',()=>{const a=image(64,64,(x,y)=>{const v=fn(x,y);return[v,v,v,255]});const d=mdGeometry(a,64,64,p);assert.deepEqual(d,mdGeometry(a,64,64,p));assert(new Set(Array.from({length:d.length/4},(_,i)=>d[i*4+2]+':'+d[i*4+3])).size>1);});
test('worst-case geometry benchmark (160k cells)',()=>{const a=image(400,400,(x,y)=>[x%256,y%256,90,255]);const t=performance.now();mdGeometry(a,400,400,p);const ms=performance.now()-t;console.log('  geometry: '+ms.toFixed(1)+' ms');assert(ms<2000);});
// Optional native Canvas integration, not represented as a browser/device test.
if(process.env.MD_CANVAS_MODULE){
 const {createCanvas,Path2D}=await import(process.env.MD_CANVAS_MODULE);
 const fx7NewCanvas=(w,h)=>createCanvas(w,h);
 const render=new Function('fx7NewCanvas','Path2D',core+cut('let mdPaperTile = null;','function svRender(')+';return mdRender;')(fx7NewCanvas,Path2D);
 const src=createCanvas(512,768),ctx=src.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,512,768);ctx.fillStyle='#111';ctx.fillRect(64,64,180,650);ctx.fillStyle='#999';ctx.fillRect(256,128,210,550);
 const pixels=cv=>cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
 test('canvas: flat background, two inks only (excluding antialias)',()=>{const out=render(src,512,768,{...p,grain:0});const data=pixels(out);assert.deepEqual(Array.from(data.slice(0,3)),[217,101,112]);const colors=new Set();for(let i=0;i<data.length;i+=4)colors.add(data.slice(i,i+3).join(','));assert(colors.has('32,39,35'));assert(colors.has('244,230,203'));});
 test('canvas: circles only, no rects or jitter in dot paths',()=>{const code=cut('function mdRender(','function svRender(');assert.match(code,/path\.arc\(x, y, r/);assert.doesNotMatch(code,/Math\.random|path\.rect/);});
 test('canvas: opacity zero is exact source',()=>assert.equal(render(src,512,768,{...p,opacity:0}),src));
 test('canvas: grain, blend, source overlay and palette controls affect pixels',()=>{const base=pixels(render(src,512,768,p));for(const change of [{grain:40},{background:'#008800'},{color1:'#ff0000'},{color2:'#00ff00'},{blend:'multiply'},{blend:'screen'},{blend:'overlay'},{showSource:'yes'},{opacity:50}])assert.notDeepEqual(pixels(render(src,512,768,{...p,...change})),base);});
 test('canvas: deterministic whole rendering including grain',()=>assert.deepEqual(pixels(render(src,512,768,defaults)),pixels(render(src,512,768,defaults))));
 test('canvas: 1024 and 2048 complete pipeline benchmark',()=>{for(const size of [1024,2048]){const s=createCanvas(size,size);s.getContext('2d').drawImage(src,0,0,size,size);const t=performance.now();render(s,size,size,defaults);const ms=performance.now()-t;console.log(`  ${size}×${size} canvas: ${ms.toFixed(1)} ms`);assert(ms<4000);}});
}
console.log(`${checks} Minimal Dots checks passed`);
