import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {slice} from './registry-kit.mjs';
const code=slice('function markDirty(id)','\nfunction linkTo(');
const reference=(id,links)=>{const seen=new Set(),stack=[id];while(stack.length){const c=stack.pop();if(seen.has(c))continue;seen.add(c);for(const l of links)if(l.from===c)stack.push(l.to)}return seen};
for(const links of [[],[{from:0,to:1},{from:1,to:2}], [{from:0,to:1},{from:0,to:2},{from:1,to:3},{from:2,to:3},{from:3,to:0},{from:8,to:9}],Array.from({length:1000},(_,i)=>({from:i,to:i+1}))]){
 let glassSet;let calls=0;const nodes=new Map(Array.from({length:1002},(_,id)=>[id,{type:'fill',ui:{},dirty:false}]));
 nodes.get(0).type='perspectiveWarp';nodes.get(0).ui.pviewAgenda=()=>calls++;
 const markDirty=new Function('nodes','links','refreshGlassNodes',code+';return markDirty')(nodes,links,s=>glassSet=s);
 markDirty(0);const expected=reference(0,links);assert.deepEqual([...glassSet].sort(),[...expected].sort());assert.equal(calls,1);
 for(const [id,n]of nodes)assert.equal(n.dirty,expected.has(id));
 // Edits between calls must never leave a stale cached adjacency.
 links.push({from:0,to:1001});markDirty(0);assert(nodes.get(1001).dirty);
}
const count=5000,nodes=new Map(Array.from({length:count},(_,id)=>[id,{type:'fill',ui:{}}]));const links=Array.from({length:count-1},(_,i)=>({from:i,to:i+1}));
const run=new Function('nodes','links','refreshGlassNodes',code+';return markDirty')(nodes,links,()=>{});
for(let i=0;i<5;i++)run(0);const t=performance.now();for(let i=0;i<15;i++)run(0);const ms=(performance.now()-t)/15;
assert(ms<1000);assert(nodes.get(count-1).dirty);console.log(`Dirty traversal semantics and live-link edits PASS; 5000-node mean ${ms.toFixed(2)}ms (no GPU work)`);
