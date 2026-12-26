import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {registryContext,html,slice} from './registry-kit.mjs';
const ctx=registryContext();
vm.runInContext(slice('/* NODE_GROUPS_START */','/* NODE_GROUPS_END */')+';this.layout=NODE_CONTROL_LAYOUT;this.plan=nodeControlParams;',ctx);
const golden=JSON.parse(fs.readFileSync(new URL('./fixtures/node-contract-1.40.0.json',import.meta.url)));
assert.deepEqual(Object.keys(ctx.registry).filter(k=>k!=='stickerWorkshop'),Object.keys(golden));
let grouped=0,flat=0;
for(const [type,def] of Object.entries(ctx.registry)){
 if(type!=='stickerWorkshop')assert.equal(createHash('sha256').update(JSON.stringify(def)).digest('hex'),golden[type],type+': exact 1.40.0 registry contract');
 assert(Object.hasOwn(ctx.layout,type),type+': explicitly audited');
 const groups=ctx.layout[type],params=def.params.filter(p=>p.type!=='sec');
 if(!groups.length){flat++;assert(params.length<=3,type+': intentionally flat small node');continue;}
 grouped++;
 const keys=groups.flatMap(g=>g[1].split(' '));
 assert.equal(keys.length,new Set(keys).size,type+': no duplicate controls');
 assert.deepEqual([...keys].sort(),Array.from(params,p=>p.key).sort(),type+': every field accounted for');
 assert(groups.every(g=>g[0].trim()&&g[1].trim()),type+': no empty group');
 const plan=ctx.plan(type);assert.equal(ctx.plan(type),plan,type+': bounded per-definition plan cache');
 const visible=plan.filter(p=>p.type!=='sec');
 for(const p of params.filter(p=>!p.hidden&&p.type!=='hidden'&&p.type!=='data'))assert(visible.includes(p),type+': original descriptor '+p.key);
 assert(plan.filter(p=>p.type==='sec').every(p=>p.closed),type+': collapsed descriptors');
 let current=[];
 for(const p of plan){if(p.type==='sec')current=[];else{current.push(def.params.indexOf(p));assert.deepEqual([...current].sort((a,b)=>a-b),current,type+': order within group');}}
}
class El{
 constructor(tag,cls='',text=''){this.tag=tag;this.textContent=text;this.children=[];this.attrs={};this.listeners={};this.classes=new Set(cls.split(' ').filter(Boolean));this.classList={contains:k=>this.classes.has(k),toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)};}
 append(...items){this.children.push(...items)}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.listeners[k]=v}
 click(){this.listeners.click({stopPropagation(){}})}
}
let frames=[],draws=0;
const ui=vm.createContext({E:(...a)=>new El(...a),requestAnimationFrame:fn=>frames.push(fn),drawLinks:()=>draws++});
vm.runInContext(slice('/* SECTION_UI_START */','/* SECTION_UI_END */')+';this.build=buildSection;',ui);
const body=new El('div'),n={},p={key:'colors',label:'Color',closed:false,tip:'Help'};
const a=ui.build(body,p,n),b=ui.build(body,p,{});
assert(a.box.classList.contains('is-folded'));assert(!a.box.classList.contains('fold'),'never inherit node collapse-button CSS');assert.equal(a.box.children[0].attrs['aria-expanded'],'false');
assert.equal(a.box.children[0].attrs['aria-controls'],a.body.id);assert.equal(a.box.children[0].title,'Help');
a.box.children[0].click();assert(!a.box.classList.contains('is-folded'));assert(b.box.classList.contains('is-folded'));
assert.equal(a.box.children[0].attrs['aria-expanded'],'true');
const rebuilt=ui.build(body,p,n);assert(!rebuilt.box.classList.contains('is-folded'),'same node session remembered');
const reload=ui.build(body,p,{});assert(reload.box.classList.contains('is-folded'),'load/new node starts closed');
a.box.children[0].click();b.box.children[0].click();assert.equal(frames.length,1,'no synchronous link redraw / coalesced per animation frame');frames.shift()();assert.equal(draws,1);
assert(!slice('/* SECTION_UI_START */','/* SECTION_UI_END */').replace(/\/\/[^\n]*/g,'').match(/localStorage[.(]|commit\(|requestRender\(|markDirty\(/),'UI only, no persistence/render/undo side effects');
assert(!/createElement\('details'\)|E\('summary'/.test(html),'no competing bespoke parameter accordions');
assert.match(html,/\.ctl-sec\.is-folded>\.ctl-sec-b\{display:none\}/,'nested folding remains independent');
assert.match(html,/\.ctl-sec\{min-width:0;max-width:100%/,'section can shrink inside the node');
assert.match(html,/\.ctl-sec-b\{display:flex;flex-direction:column;min-width:0;max-width:100%/,'restore original vertical control layout, no intrinsic grid expansion');
assert.match(html,/\.ctl-sec-b>\*\{min-width:0;max-width:100%\}/,'long text cannot expand whole controls');
assert.match(html,/@media\(pointer:coarse\)\{\.ctl-sec-h\{min-height:44px\}/);
assert.match(html,/if \(grpRO && n\.el\) grpRO\.unobserve\(n\.el\)/,'removed/replaced nodes detached from size observer');
console.log(`All ${grouped+flat} nodes audited: ${grouped} grouped / ${flat} intentionally flat (<=3 fields); shared section interaction and exact registry contracts PASS`);
