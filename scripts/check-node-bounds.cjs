// Browser layout regression: checks expanded registry controls, including long mask hints.
// Same external browser dependencies/environment as scripts/profile-editor.cjs.
const fs=require('node:fs'),cp=require('node:child_process');
const {chromium}=require(process.env.EDITOR_PLAYWRIGHT||'playwright-core');
const imported=require(process.env.EDITOR_CHROMIUM||'@sparticuz/chromium'),ch=imported.default||imported;
(async()=>{
 let source=process.env.EDITOR_PROFILE_REF?cp.execFileSync('git',['show',process.env.EDITOR_PROFILE_REF+':index.html'],{maxBuffer:10000000}).toString():fs.readFileSync('index.html','utf8');
 source=source.replace('\nitInit();','\nwindow.__bounds={NODE_TYPES,createNode,removeNode,connect,restoreGraph};\nitInit();');
 const browser=await chromium.launch({executablePath:await ch.executablePath(),args:[...ch.args,'--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless:true});
 const reports=[];
 for(const {mobile,sheet} of [{mobile:false,sheet:false},{mobile:true,sheet:false},{mobile:true,sheet:true}]){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url()==='http://127.0.0.1:8932/'?r.fulfill({contentType:'text/html',body:source}):r.request().url().startsWith('http://127.0.0.1:8932/')?r.continue():r.abort());
 await page.goto('http://127.0.0.1:8932/');await page.waitForFunction(()=>window.__bounds);
 const result=await page.evaluate(({mobile,sheet})=>{
 const a=__bounds;a.restoreGraph({nodes:[],links:[]});const failures=[],types=[];
 for(const [type,def] of Object.entries(a.NODE_TYPES)){
  const n=a.createNode(type,0,0);
  // Use the actual node body and original controls; neutralise camera transforms only.
  document.body.append(n.el);n.el.style.cssText+=';position:fixed;left:10px;top:10px;transform:none;z-index:999999';
  if(sheet){n.el.classList.add('in-sheet');n.el.style.setProperty('width','350px','important');}
  for(const b of n.el.querySelectorAll('.ctl-sec-h'))if(b.getAttribute('aria-expanded')==='false')b.click();
  if(n.maskStatusEl)n.maskStatusEl.textContent='Cobertura: 85% · 1 efeito: Mask (brush) · same image in both points: painting erases';
  // Force real-world long labels/filenames too (text must clip/wrap, never grow the node).
  for(const e of n.el.querySelectorAll('div.fname'))if(!n.maskStatusEl||e!==n.maskStatusEl)e.textContent='reference-image-with-a-very-long-file-name-for-layout-validation-0123456789.png';
  const box=n.el.getBoundingClientRect();let checked=0;
  const candidates=n.el.querySelectorAll('.ctl-sec,.ctl-sec-b,[data-pkey],.fname,.mask-ctl,.prow,.ctrlrow,.psel,.stack,.stk-bar,.stk-head,.vandal-panel,.hm-palette,.dsdock,textarea,input,button,canvas,svg');
  for(const el of candidates){
   if(el.closest('.nhead,.animbox')||el.matches('.hm-resize,.socket')||el.closest('.hm-resize'))continue;
   const r=el.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')continue;
   // Ignore intentional drawing/text clipping inside controls, but not overflow of controls themselves.
   if(r.left<box.left-1||r.right>box.right+1)failures.push({type,element:el.tagName+'.'+el.className,key:el.dataset.pkey||'',left:+(r.left-box.left).toFixed(1),right:+(r.right-box.right).toFixed(1),nodeWidth:box.width});
   checked++;
  }
  types.push({type,checked});a.removeNode(n.id);
 }
 return {types,failures};
 },{mobile,sheet});
 reports.push({mobile,sheet,layout:!mobile?'desktop':sheet?'mobile-sheet':'mobile-graph',errors,...result});await page.close();
 }
 await browser.close();console.log(JSON.stringify(reports,null,2));if(!process.env.EDITOR_PROFILE_REF&&reports.some(r=>r.failures.length||r.errors.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
