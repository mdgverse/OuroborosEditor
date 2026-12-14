// Deterministic Node-only microbenchmark; does not measure rendering or GPU work.
// Run with PROFILE_REF=<git ref> for the before implementation.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
const html=process.env.PROFILE_REF?execFileSync('git',['show',process.env.PROFILE_REF+':index.html'],{maxBuffer:10000000}).toString():fs.readFileSync('index.html','utf8');
const start=html.indexOf('function markDirty(id)'),code=html.slice(start,html.indexOf('\nfunction linkTo(',start));
const results=[];
for(const count of [100,1000,5000]){
 const nodes=new Map(Array.from({length:count},(_,id)=>[id,{id,type:'fill',ui:{}}]));
 const links=Array.from({length:count-1},(_,i)=>({from:i,to:i+1,input:0}));
 const fn=new Function('nodes','links','refreshGlassNodes',code+';return markDirty')(nodes,links,()=>{});
 for(let i=0;i<5;i++)fn(0);
 const times=[];for(let i=0;i<15;i++){const t=performance.now();fn(0);times.push(performance.now()-t);}
 times.sort((a,b)=>a-b);results.push({nodes:count,links:links.length,medianMs:times[7],p95Ms:times[14]});
}
console.log(JSON.stringify(results,null,2));
