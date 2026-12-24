import fs from 'node:fs';import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const api=new Function(extract('/* COMPOSITION_GRID_PURE_START */','/* COMPOSITION_GRID_PURE_END */')+';return {cgNormalize,cgGeometry,cgSnapPoint,CG_TYPES}')();
const {cgNormalize,cgGeometry,cgSnapPoint,CG_TYPES}=api;
assert.deepEqual(cgNormalize(null),cgNormalize());assert.equal(cgNormalize().visible,false);assert.equal(cgNormalize().snap,false);assert.equal(cgNormalize({columns:1000}).columns,64);assert.equal(cgNormalize({type:'missing'}).type,'Modular');
for(const type of CG_TYPES){const geo=cgGeometry(1000,800,{type});assert(geo.lines.length+geo.dots.length>0);assert(geo.lines.length<=4096);assert.deepEqual(geo,cgGeometry(1000,800,{type}));for(const line of geo.lines){assert(line.every(Number.isFinite));for(let i=0;i<4;i++)assert(line[i]>=geo.bounds[i%2]-1e-6&&line[i]<=geo.bounds[i%2+2]+1e-6);}}
const geo=cgGeometry(1000,800,{type:'Modular',columns:4,rows:4,margin:0,gutter:0});assert.deepEqual(cgSnapPoint(247,198,geo,8),[250,200]);assert.deepEqual(cgSnapPoint(230,180,geo,8),[230,180]);
assert.notDeepEqual(cgGeometry(1000,800,{columns:4}),cgGeometry(1000,800,{columns:5}));assert.notDeepEqual(cgGeometry(1000,800,{margin:0}),cgGeometry(1000,800,{margin:50}));assert.notDeepEqual(cgGeometry(1000,800,{gutter:0}),cgGeometry(1000,800,{gutter:23}));
const screen=extract('function cgSnapScreen(','function cgOpen(');const snapScreen=new Function('compositionGrid','cgLastRes','cgGetGeometry','cgSnapPoint',screen+';return cgSnapScreen;')({visible:true,snap:true,tolerance:8},{w:1000,h:800},()=>geo,cgSnapPoint);
for(const zoom of [.1,.5,1,4,20]){const g={ox:63,oy:-22,dwc:1000*zoom,dhc:800*zoom};const p=snapScreen(g.ox+250*zoom+2,g.oy+200*zoom+2,g);assert(Math.abs(p[0]-(g.ox+250*zoom))<1e-6);assert(Math.abs(p[1]-(g.oy+200*zoom))<1e-6);}
const disabled=new Function('compositionGrid','cgLastRes',screen+';return cgSnapScreen;')({visible:false,snap:true},{w:1000,h:800});assert.deepEqual(disabled(3,4,{}),[3,4]);
assert.match(extract('function serialize() {','function commit() {'),/compositionGrid: \{ \.\.\.compositionGrid \}/);assert.match(html,/compositionGrid=cgNormalize\(data.compositionGrid\)/);assert.match(html,/if\(!compositionGrid.visible\|\|!compositionGrid.snap\)layerSnap\(P, g\)/);
const gridCode=extract('/* COMPOSITION_GRID_PURE_START */','function onXfDown(');assert(!gridCode.includes('markDirty('),'guide settings never invalidate image effects');assert(gridCode.includes('pointer-events:none'));
console.log('Composition grid: 16 families, finite/bounded deterministic geometry, controls, optional snap, gutter/margins, screen-space tolerance at 5 zoom levels and persistence hooks PASS');
