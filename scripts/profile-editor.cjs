/* Optional real-browser sweep. Dependencies live outside Git:
   EDITOR_PLAYWRIGHT=/path/to/playwright-core
   EDITOR_CHROMIUM=/path/to/@sparticuz/chromium/build/index.js
   EDITOR_PROFILE_REF=<git ref> to profile an unchanged baseline.
   Serve repository on EDITOR_URL (default http://127.0.0.1:8932).
   Test hooks are injected into the served response, never shipped in the app. */
const fs=require('node:fs'),cp=require('node:child_process');
const {chromium}=require(process.env.EDITOR_PLAYWRIGHT || 'playwright-core');
const ch=require(process.env.EDITOR_CHROMIUM || '@sparticuz/chromium');
const Chromium=ch.default||ch;
(async()=>{
 let source=process.env.EDITOR_PROFILE_REF?cp.execFileSync('git',['show',process.env.EDITOR_PROFILE_REF+':index.html'],{maxBuffer:10000000}).toString():fs.readFileSync('index.html','utf8');
 source=source.replace('\nitInit();',`\nwindow.__editorTest={NODE_TYPES,createNode,removeNode,buildNodeEl,buildControls,evalNode,readResult,markDirty,serialize,restoreGraph,connect,requestRender,renderAddList,openAddMenu,hideAddMenu,commit,undo,redo,
 get nodes(){return nodes}, get links(){return links}, get pool(){return pool}, setFast(v){FX_FAST=v}, finish(){gl.finish()},
 get undoLength(){return undoStack.length}, get renderQueued(){return renderQueued}};\nitInit();`);
 if(process.env.EDITOR_ANDROID_PAYLOAD)source=source.replace('const EE_DOCK_H = true;', 'const EE_DOCK_H = false;');
 const browser=await chromium.launch({executablePath:await Chromium.executablePath(),args:[...Chromium.args,'--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless:true});
 const report={baseline:process.env.EDITOR_PROFILE_REF||'working',environment:'Headless Chromium / SwiftShader (not hardware GPU or Android)',runs:[]};
 for(let run=0;run<3;run++){
 const page=await browser.newPage({viewport:{width:1280,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const url=route.request().url();if(url=== (process.env.EDITOR_URL||'http://127.0.0.1:8932')+'/')return route.fulfill({contentType:'text/html',body:source});if(!url.startsWith(process.env.EDITOR_URL||'http://127.0.0.1:8932'))return route.abort();return route.continue();});
 await page.addInitScript(()=>{window.__gpuCalls={};for(const Class of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){if(!Class)continue;for(const method of ['compileShader','linkProgram','texImage2D','readPixels','drawArrays']){const original=Class.prototype[method];Class.prototype[method]=function(...args){const t=performance.now();try{return original.apply(this,args)}finally{const entry=window.__gpuCalls[method]??={count:0,ms:0};entry.count++;entry.ms+=performance.now()-t}}}}const Original=ResizeObserver;let observed=0;window.__observedNodes=()=>observed;window.ResizeObserver=class extends Original{constructor(cb){super(cb);this.targets=new Set()}observe(el,...rest){if(el.classList?.contains('node')&&!this.targets.has(el)){this.targets.add(el);observed++}super.observe(el,...rest)}unobserve(el){if(this.targets.delete(el))observed--;super.unobserve(el)}disconnect(){observed-=this.targets.size;this.targets.clear();super.disconnect()}}});
 const start=Date.now();await page.goto((process.env.EDITOR_URL||'http://127.0.0.1:8932')+'/',{waitUntil:'load'});await page.waitForFunction(()=>!!window.__editorTest);const startupMs=Date.now()-start;
 const result=await page.evaluate(async(legacy)=>{
 const a=window.__editorTest,now=()=>performance.now(), stats={registry:Object.keys(a.NODE_TYPES).length,failures:[],renderHashes:{},renderMs:{},createMs:{},paramSignatures:{},toggleMs:[],menusMs:[],sweep:[]};
 const clear=()=>a.restoreGraph({nodes:[],links:[]});clear();
 for(const [type,def] of Object.entries(a.NODE_TYPES)){
  let n;try{const t=now();n=a.createNode(type,0,0);stats.createMs[type]=now()-t;let ph=2166136261;for(const c of JSON.stringify(n.params).replace(/lyr_[a-z0-9]+_/g,'lyr_TIME_'))ph=Math.imul(ph^c.charCodeAt(0),16777619);stats.paramSignatures[type]=ph>>>0;
   const groups=[...n.el.querySelectorAll('.ctl-sec')],open=groups.filter(g=>!g.classList.contains('fold')&&!g.classList.contains('is-folded'));
   stats.sweep.push({type,emptyGroups:groups.filter(g=>!g.querySelector(':scope > .ctl-sec-b')?.children.length).length,groups:groups.length,labels:groups.map(g=>g.querySelector(':scope > .ctl-sec-h')?.textContent),open:open.length,ungrouped:[...n.el.querySelectorAll('[data-pkey]')].filter(e=>!e.closest('.ctl-sec')).map(e=>e.dataset.pkey)});
   for(const g of groups){const btn=g.querySelector(':scope > .ctl-sec-h');const t=now();btn.click();btn.click();stats.toggleMs.push(now()-t);}
  }catch(e){stats.failures.push(type+': '+e.message)}finally{if(n)a.removeNode(n.id)}
 }
 stats.resizeObservedAfterRemoval=window.__observedNodes();
 clear();
 const fill=a.createNode('fill',0,0,{params:{fw:96,fh:96,modo:'gradiente'}});
 for(const type of ['brightness','transform','minimalDots','spiderVerse','halfmode','collage','blobTracker','paperTexture','ascii','distressor','vandal']){
  const n=a.createNode(type,300,0);a.connect(fill.id,n.id,0);a.setFast(false);
  const t=now();const r=a.evalNode(n.id);a.finish();stats.renderMs[type]=now()-t;
  if(!r){stats.failures.push(type+': null output');continue;}
  const cv=a.readResult(r),data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let hash=2166136261;for(const byte of data)hash=Math.imul(hash^byte,16777619);
  stats.renderHashes[type]={width:cv.width,height:cv.height,hash:hash>>>0};
  const warm=now();for(let i=0;i<100;i++)a.evalNode(n.id);stats.renderMs[type+'Cached100']=now()-warm;
  a.removeNode(n.id);
 }
 const data=JSON.parse(a.serialize());a.restoreGraph(data);stats.saveLoadParamsMatch=JSON.stringify(JSON.parse(a.serialize()).nodes.map(n=>n.params))===JSON.stringify(data.nodes.map(n=>n.params));
 for(let i=0;i<15;i++){const t=now();a.openAddMenu(200,200);a.renderAddList('color');a.hideAddMenu();stats.menusMs.push(now()-t);}
 clear();stats.resizeObservedAfterClear=window.__observedNodes();
 // A real project fixture from the previous release, not a synthetic JSON-only round trip.
 if(legacy){a.restoreGraph(legacy);stats.legacyProjectMatch=legacy.nodes.every(old=>JSON.stringify(a.nodes.get(old.id)?.params)===JSON.stringify(old.params));clear();}
 const f=a.createNode('fill',0,0,{params:{fw:64,fh:64}}),tone=a.createNode('brightness',300,0,{params:{contrast:17,saturation:72}}),out=a.createNode('output',600,0);
 a.connect(f.id,tone.id,0);a.connect(tone.id,out.id,0);a.commit();
 const snap=a.serialize(),undoBefore=a.undoLength;
 for(const b of f.el.querySelectorAll('.ctl-sec-h')){b.click();b.click()}
 stats.sectionToggleKeepsProject=a.serialize()===snap&&a.undoLength===undoBefore;
 const select=f.el.querySelector('[data-pkey="modo"] select');select.value='gradiente';select.dispatchEvent(new Event('change',{bubbles:true}));
 stats.controlChangesParam=f.params.modo==='gradiente';a.undo();stats.undoWorks=a.nodes.get(f.id)?.params.modo==='solido';a.redo();stats.redoWorks=a.nodes.get(f.id)?.params.modo==='gradiente';
 stats.legacyProject=JSON.parse(a.serialize());
 const previewStart=now();a.requestRender();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));stats.previewFrameMs=now()-previewStart;
 clear();
 for(let cycle=0;cycle<5;cycle++){for(let i=0;i<100;i++)a.createNode('brightness',i*10,0);clear();}
 stats.observedAfter500NodeChurn=window.__observedNodes();stats.gpuCalls=window.__gpuCalls;
 return stats;
 },process.env.EDITOR_PROJECT_FIXTURE?JSON.parse(fs.readFileSync(process.env.EDITOR_PROJECT_FIXTURE,'utf8')):null);
 if(run===0&&process.env.EDITOR_WRITE_FIXTURE)fs.writeFileSync(process.env.EDITOR_WRITE_FIXTURE,JSON.stringify(result.legacyProject,null,2)+'\n');delete result.legacyProject;
 report.runs.push({startupMs,errors,...result});await page.close();
 }
 // Touch-emulated smoke uses actual controls and computed 44px targets.
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await mobile.route('**/*',async route=>{if(route.request().url()===(process.env.EDITOR_URL||'http://127.0.0.1:8932')+'/')return route.fulfill({contentType:'text/html',body:source});if(!route.request().url().startsWith(process.env.EDITOR_URL||'http://127.0.0.1:8932'))return route.abort();return route.continue()});
 await mobile.goto((process.env.EDITOR_URL||'http://127.0.0.1:8932')+'/');await mobile.waitForFunction(()=>!!window.__editorTest);
 report.mobile=await mobile.evaluate(()=>{const a=__editorTest,n=a.createNode('minimalDots',0,0);n.el.style.cssText='position:fixed;left:10px;top:10px;width:300px;z-index:999999;transform:none';document.body.append(n.el);const b=n.el.querySelector('.ctl-sec-h');b.dataset.testid='touch-section';const result={coarse:matchMedia('(pointer:coarse)').matches,headerHeight:b?.getBoundingClientRect().height,collapsed:b?.getAttribute('aria-expanded')};return result});
 if(process.env.EDITOR_PROFILE_REF){report.mobile.expandedAfterTap='not tested on baseline';}else {await mobile.locator('[data-testid="touch-section"]').tap({timeout:3000});}report.mobile.expandedAfterTap=await mobile.locator('[data-testid="touch-section"]').getAttribute('aria-expanded');
 await browser.close();
 if(report.runs.some(r=>r.errors.length||r.failures.length||!r.saveLoadParamsMatch||!r.controlChangesParam||!r.undoWorks||!r.redoWorks||(process.env.EDITOR_PROJECT_FIXTURE&&!r.legacyProjectMatch)))throw Error('Browser regression: '+JSON.stringify(report));
 if(!process.env.EDITOR_PROFILE_REF&&report.runs.some(r=>r.sweep.some(n=>n.open||n.emptyGroups||n.ungrouped.length>3)||r.resizeObservedAfterClear!==0||r.observedAfter500NodeChurn!==0||!r.sectionToggleKeepsProject))throw Error('Section/lifecycle regression: '+JSON.stringify(report));
 console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
