/* Optional native Chromium integration / RGBA PNG regression.
   Dependencies outside Git: EDITOR_PLAYWRIGHT and EDITOR_CHROMIUM.
   Output images/report go to STICKER_TEST_OUT (default /tmp/sticker-workshop-check).
   Test API is response-injected only, never shipped. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.EDITOR_PLAYWRIGHT||'playwright-core');
const imported=require(process.env.EDITOR_CHROMIUM||'@sparticuz/chromium'),Ch=imported.default||imported;
(async()=>{
 const out=process.env.STICKER_TEST_OUT||'/tmp/sticker-workshop-check';fs.mkdirSync(out,{recursive:true});
 const source=fs.readFileSync('index.html','utf8').replace('\nitInit();',`\nwindow.__st={stRender,stParams,stProjection,tlNewTf,stMask,stFoldGeometry,stExportCanvas,stFocus,stChanged,stFinishSelection,createNode,connect,evalNode,readResult,markDirty,serialize,restoreGraph,loadGraphData,commit,undo,redo,ssClose,drawPreview,requestRender,pv,
 get nodes(){return nodes}, get selection(){return stSession}, get overlay(){return stOverlay}, get sidebar(){return stSidebar},get fast(){return FX_FAST},set fast(v){FX_FAST=v},
 backup(){const d=JSON.parse(serialize());d.images={};for(const [id,rec]of imageStore)if(rec.dataUrl)d.images[id]=mediaGuardado(rec);return d;}};\nitInit();`);
 const browser=await chromium.launch({executablePath:await Ch.executablePath(),args:Ch.args,headless:true});
 const errors=[];const open=async(mobile=false)=>{const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:1000},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>r.request().url()==='http://editor.test/'?r.fulfill({contentType:'text/html',body:source}):r.request().url().startsWith('data:')?r.continue():r.abort());await p.goto('http://editor.test/');await p.waitForFunction(()=>!!window.__st);for(const d of await p.locator('.xdlg-back').all()){const b=d.getByRole('button',{name:/^(Cancel|Close|Manter meus dados)$/});if(await b.count())await b.first().click();}await p.evaluate(()=>__st.ssClose());return p;};
 try{
 const page=await open();
 const result=await page.evaluate(async()=>{
  const a=__st,check=(v,m)=>{if(!v)throw Error(m);},pixel=(cv,x,y)=>Array.from(cv.getContext('2d').getImageData(Math.round(x),Math.round(y),1,1).data),hash=cv=>{let h=0;for(const v of cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data)h=(Math.imul(h,31)+v)|0;return h;};
  const src=document.createElement('canvas');src.width=src.height=256;const g=src.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,256,256);g.fillStyle='#df304c';g.fillRect(40,40,176,176);g.fillStyle='#10252c';g.font='bold 32px sans-serif';g.fillText('OURO',52,124);g.fillStyle='#fff';g.fillRect(105,150,30,20);
  const original=hash(src),base={...a.stParams({}),artScale:100,softness:0,rounding:0,edgeSmooth:.1,shadow:'no',map:'none',detail:0,border:4,cut:'edge'};
  const plain=a.stRender(src,256,256,base),px=pixel(plain,0,0);check(px[3]===0,'background transparent');check(pixel(plain,33,128)[3]===255&&pixel(plain,33,128)[0]>245,'white die-cut border');check(pixel(plain,120,160)[3]===255,'enclosed white detail preserved');
  const selection=[{mode:'replace',points:[[0,0],[.5,0],[.5,1],[0,1]]}],holo=a.stRender(src,256,256,{...base,map:'holo',mapIntensity:100,selection});
  check(JSON.stringify(pixel(holo,180,140))===JSON.stringify(pixel(plain,180,140)),'map must not leak outside selection');check(JSON.stringify(pixel(holo,70,140))!==JSON.stringify(pixel(plain,70,140)),'map visible inside selection');
  const inv=a.stRender(src,256,256,{...base,map:'holo',mapIntensity:100,selection,invertSelection:'yes'});check(JSON.stringify(pixel(inv,70,140))===JSON.stringify(pixel(plain,70,140)),'inverted selection outside');check(JSON.stringify(pixel(inv,180,140))!==JSON.stringify(pixel(plain,180,140)),'inverted selection inside');
  const shape=(mode,x0,y0,x1,y1)=>({mode,points:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]});
  const mask=a.stMask(256,256,{...base,selection:[shape('replace',.1,.1,.5,.8),shape('add',.5,.1,.9,.8),shape('subtract',.3,.3,.7,.6)]});check(pixel(mask,50,50)[3]===255&&pixel(mask,200,50)[3]===255&&pixel(mask,128,128)[3]===0,'selection replace/add/subtract');
  const feather=a.stMask(256,256,{...base,selection,feather:2});check(pixel(feather,128,128)[3]>20&&pixel(feather,128,128)[3]<240,'feather intermediate alpha');
  const materials={};for(const map of ['holo','glitter','metal','matte']){materials[map]=hash(a.stRender(src,256,256,{...base,map,mapIntensity:100}));check(materials[map]!==hash(plain),map+' changes pixels');}
  const folded={},samples={};for(const fold of ['tilt','fold']){
   const p={...base,fold,foldSize:38,foldAngle:45,curvature:0,backColor:'#eee9dc'},cv=a.stRender(src,256,256,p),f=a.stFoldGeometry(plain.stBounds.map((v,i)=>v*256),p),x=(f.a[0]+f.z[0]+f.tip[0])/3,y=(f.a[1]+f.z[1]+f.tip[1])/3,c=pixel(cv,x,y);samples[fold]={x,y,rgba:c};check(c[3]===255,'opaque fold back '+fold);check(c[1]>170&&Math.abs(c[0]-c[1])<30,'backing is paper, not leaked red front '+fold);folded[fold]=cv.toDataURL();
  }
  check(folded.fold!==folded.tilt,'fold modes differ');
  const tear=a.stRender(src,256,256,{...base,tear:'top',tearDepth:25,tearWidth:35,fiber:80});check(pixel(tear,128,45)[3]===0,'tear notch removed');check(pixel(tear,128,205)[3]===255,'opposite edge remains');
  const lightA=a.stRender(src,256,256,{...base,map:'holo',mapIntensity:80,lightX:0,lightY:0}),lightB=a.stRender(src,256,256,{...base,map:'holo',mapIntensity:80,lightX:100,lightY:100});check(hash(lightA)!==hash(lightB),'light changes material');
  const shadow=a.stRender(src,256,256,{...base,shadow:'yes',shadowOffset:5,shadowBlur:2}),noExportShadow=a.stRender(src,256,256,{...base,shadow:'yes',exportShadow:'no'},true);check(hash(shadow)!==hash(plain),'cast shadow visible');check(hash(noExportShadow)===hash(plain),'shadow excluded at export');
  const transparent=a.stRender(src,256,256,{...base,cut:'alpha',base:'clear',artScale:75,artRotation:23,flip:'x'});check(pixel(transparent,0,0)[3]===0,'transformed image keeps outside alpha');
  check(hash(src)===original,'source never mutated');
  // Open the encoded PNG again, rather than inspecting only an unencoded canvas.
  const png=folded.fold,img=new Image();img.src=png;await img.decode();const decoded=document.createElement('canvas');decoded.width=img.width;decoded.height=img.height;decoded.getContext('2d').drawImage(img,0,0);check(pixel(decoded,0,0)[3]===0,'encoded PNG retains transparency');check(pixel(decoded,33,128)[3]===255,'encoded PNG retains border');check(pixel(decoded,samples.fold.x,samples.fold.y)[3]===255,'encoded PNG retains opaque backing');
  const big=document.createElement('canvas');big.width=1600;big.height=1200;big.getContext('2d').drawImage(src,0,0,1600,1200);const t=performance.now();a.stRender(big,1600,1200,{...base,map:'holo',fold:'fold',tear:'left'});const render2MPms=performance.now()-t;
  const previewCanvas=document.createElement('canvas');previewCanvas.width=720;previewCanvas.height=540;previewCanvas.getContext('2d').drawImage(src,0,0,720,540);const previewTimes=[];for(let k=0;k<3;k++){const pt=performance.now();a.stRender(previewCanvas,720,540,{...base,map:'holo',fold:'fold',tear:'left'});previewTimes.push(performance.now()-pt);}const renderPreviewMs=previewTimes.sort((a,b)=>a-b)[1];previewCanvas.width=480;previewCanvas.height=360;previewCanvas.getContext('2d').drawImage(src,0,0,480,360);const fastTimes=[];for(let k=0;k<3;k++){const t=performance.now();a.stRender(previewCanvas,480,360,{...base,map:'holo',fold:'fold',tear:'left'});fastTimes.push(performance.now()-t);}const renderInteractive480Ms=fastTimes.sort((a,b)=>a-b)[1];
  return {renderPreviewMs,renderInteractive480Ms,fixture:src.toDataURL(),plain:plain.toDataURL(),holo:holo.toDataURL(),tear:tear.toDataURL(),...folded,backSamples:samples,materials,render2MPms};
 });
 for(const key of ['fixture','plain','holo','tear','fold','tilt']){fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(result[key].split(',')[1],'base64'));delete result[key];}
 // Create the actual node and use its upload control, preserving normal Image-node ownership.
 const id=await page.evaluate(()=>{const a=__st;a.restoreGraph({nodes:[],links:[]});const n=a.createNode('stickerWorkshop',0,0);a.stFocus(n);return n.id;});
 await page.evaluate(id=>{const n=__st.nodes.get(id);document.body.append(n.el);n.el.style.cssText='position:fixed;left:10px;top:20px;z-index:9000;width:240px';},id);
 await page.locator('.st-tabpage input[type=file]').setInputFiles(path.join(out,'fixture.png'));
 await page.waitForFunction(id=>{const n=__st.nodes.get(id);return n&&[...__st.nodes.values()].some(n=>n.type==='image'&&n.imgId!=null);},id);
 await page.locator('.st-bar').getByRole('button',{name:'Painel lateral',exact:true}).click();
 const sidebar=page.locator('.st-sidebar');assert(await sidebar.isVisible());assert.equal(await sidebar.getByRole('tab').count(),6);
 for(const name of ['Forma','Material','Dobras','Rasgos','Luz','Imagem']){await sidebar.getByRole('tab',{name,exact:true}).click();assert.equal(await sidebar.locator('.st-tabpage:not([hidden])').getAttribute('data-tab'),name);}
 const integration=await page.evaluate(id=>{
  const a=__st,n=a.nodes.get(id);n.params={...n.params,cut:'edge',artScale:100,softness:0,rounding:0,shadow:'no',fold:'fold',border:4,foldSize:38};a.stChanged(n,[],true);a.stFocus(n);a.drawPreview(a.evalNode(id),false);
  const first=a.stExportCanvas(n,1),twice=a.stExportCanvas(n,2);if(first.width!==256||twice.width!==512)throw Error('original/2x dimensions');
  const savedTransform=n.animVal;n.animVal={...a.tlNewTf(),opa:.5};const transformed=a.stExportCanvas(n,1),alpha=transformed.getContext('2d').getImageData(80,140,1,1).data[3];if(alpha<120||alpha>135)throw Error('export must include node transform opacity');n.animVal=savedTransform;
  const projection=a.stProjection({animVal:{...a.tlNewTf(),'loc.x':20,'loc.y':-15,'rot.z':25,sca:.8}},256,256,{ox:5,oy:8,w:512,h:512}),q=projection.project(.23,.68),r=projection.unproject(...q);if(Math.abs(r[0]-.23)+Math.abs(r[1]-.68)>1e-8)throw Error('project/unproject transform');
  const next=a.createNode('brightness',300,0);a.connect(id,next.id,0);if(!a.evalNode(next.id))throw Error('downstream propagation');
  a.fast=true;a.markDirty(id);const preview=a.evalNode(id);a.fast=false;if(a.readResult(preview).getContext('2d').getImageData(0,0,1,1).data[3]!==0)throw Error('graph pipeline alpha');
  const s=n.params.mapIntensity;a.commit();n.params.mapIntensity=88;a.stChanged(n,[],true);a.undo();if(a.nodes.get(id).params.mapIntensity!==s)throw Error('undo');a.redo();if(a.nodes.get(id).params.mapIntensity!==88)throw Error('redo');
  return {previewSize:[preview.w,preview.h],exportSize:[first.width,first.height],export2x:[twice.width,twice.height]};
 },id);
 // Undo/rebuild deliberately closes the movable panel; reopen current controls.
 await page.evaluate(id=>{const a=__st,n=a.nodes.get(id);a.pv.zoom=.8;a.pv.panX=10;a.pv.panY=5;a.stFocus(n);a.drawPreview(a.evalNode(id),false);},id);
 const getHandle=async name=>{const box=await page.locator('.st-overlay [data-handle='+name+']').first().boundingBox();assert(box);return {x:box.x+box.width/2,y:box.y+box.height/2};};
 const light=await getHandle('light'),beforeLight=await page.evaluate(id=>__st.nodes.get(id).params.lightX,id);await page.mouse.move(light.x,light.y);await page.mouse.down();await page.mouse.move(light.x+28,light.y+15,{steps:4});await page.mouse.up();
 assert((await page.evaluate(id=>__st.nodes.get(id).params.lightX,id))>beforeLight);
 const fold=await getHandle('fold'),beforeFold=await page.evaluate(id=>__st.nodes.get(id).params.foldSize,id);await page.mouse.move(fold.x,fold.y);await page.mouse.down();await page.mouse.move(fold.x-20,fold.y+10,{steps:3});await page.mouse.up();assert.notEqual(await page.evaluate(id=>__st.nodes.get(id).params.foldSize,id),beforeFold);
 // Polygon selection through real pointer events, normalized independently of zoom/pan.
 await page.evaluate(id=>{const a=__st;a.stFocus(a.nodes.get(id),'polygon');a.drawPreview(a.evalNode(id),false);},id);
 const geo=await page.evaluate(()=>__st.overlay.geo);for(const [x,y]of [[.25,.25],[.65,.25],[.65,.7]])await page.mouse.click(geo.ox+geo.w*x,geo.oy+geo.h*y);
 await page.evaluate(id=>__st.stFinishSelection(__st.nodes.get(id)),id);assert.equal(await page.evaluate(id=>__st.nodes.get(id).params.selection[0].points.length,id),3);
 await page.evaluate(id=>{const a=__st;a.nodes.get(id).params.selectionMode='add';a.stFocus(a.nodes.get(id),'free');a.drawPreview(a.evalNode(id),false);},id);
 await page.mouse.move(geo.ox+geo.w*.3,geo.oy+geo.h*.3);await page.mouse.down();for(const [x,y]of [[.4,.3],[.4,.5],[.3,.5]])await page.mouse.move(geo.ox+geo.w*x,geo.oy+geo.h*y,{steps:3});await page.mouse.up();assert.equal(await page.evaluate(id=>__st.nodes.get(id).params.selection.length,id),2);
 await page.evaluate(id=>{const a=__st;a.undo();if(a.nodes.get(id).params.selection.length!==1)throw Error('undo lasso');a.redo();if(a.nodes.get(id).params.selection.length!==2)throw Error('redo lasso');a.stFocus(a.nodes.get(id),'free');a.drawPreview(a.evalNode(id),false);},id);
 const panBefore=await page.evaluate(id=>{const a=__st;a.stFocus(a.nodes.get(id),'handles');a.drawPreview(a.evalNode(id),false);return {x:a.pv.panX,p:a.overlay.geo.project(.8,.8)};},id);await page.mouse.move(...panBefore.p);await page.mouse.down();await page.mouse.move(panBefore.p[0]+24,panBefore.p[1]+12);await page.mouse.up();assert((await page.evaluate(()=>__st.pv.panX))>panBefore.x);
 const oldZoom=await page.evaluate(()=>__st.pv.zoom);await page.mouse.move(geo.ox+geo.w*.5,geo.oy+geo.h*.5);await page.mouse.wheel(0,-120);await page.waitForTimeout(100);assert((await page.evaluate(()=>__st.pv.zoom))>oldZoom);
 const backup=await page.evaluate(()=>__st.backup()),expected=backup.nodes.find(n=>n.id===id).params;
 const reopened=await open();await reopened.evaluate(async data=>{await __st.loadGraphData(data);},backup);const restored=await reopened.evaluate(id=>__st.nodes.get(id).params,id);assert.deepEqual(JSON.parse(JSON.stringify(restored)),expected);assert(await reopened.evaluate(id=>!!__st.evalNode(id),id));
 await reopened.close();
 // Reopen controls and click the actual export button, then decode its downloaded PNG.
 await page.evaluate(id=>{const n=__st.nodes.get(id);n.el.querySelector('.st-bar button').click();},id);
 const lightTab=page.locator('.st-sidebar').getByRole('tab',{name:'Luz',exact:true});await lightTab.click();
 const slider=page.locator('.st-sidebar [data-pkey=lightIntensity]');await slider.click();const edit=slider.locator('input.numedit');await edit.fill('125');await edit.press('Enter');assert.equal(await page.evaluate(id=>__st.nodes.get(id).params.lightIntensity,id),125);
 await page.locator('.st-sidebar [data-pkey=exportScale] select').selectOption('2');
 const downloadEvent=page.waitForEvent('download');await page.getByRole('button',{name:'Exportar PNG transparente',exact:true}).click();const download=await downloadEvent;await download.saveAs(path.join(out,'download.png'));
 const rgba=await page.evaluate(async data=>{const img=new Image();img.src=data;await img.decode();const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const g=cv.getContext('2d');g.drawImage(img,0,0);const bytes=g.getImageData(0,0,cv.width,cv.height).data;let zero=0,solid=0;for(let i=3;i<bytes.length;i+=4){if(bytes[i]===0)zero++;if(bytes[i]===255)solid++;}return {width:img.width,height:img.height,zero,solid};},'data:image/png;base64,'+fs.readFileSync(path.join(out,'download.png')).toString('base64'));assert(rgba.zero>0&&rgba.solid>0);assert.equal(rgba.width,512);
 await page.screenshot({path:path.join(out,'desktop.png')});
 const mobile=await open(true);await mobile.evaluate(async data=>{await __st.loadGraphData(data);},backup);await mobile.locator('#mGoPreview').tap();await mobile.evaluate(id=>{const a=__st,n=a.nodes.get(id);a.stFocus(n);n.el.querySelector('.st-bar button').click();},id);const mobileSide=mobile.locator('.st-sidebar');await mobileSide.getByRole('tab',{name:'Material',exact:true}).tap();const bounds=await mobileSide.boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=391);await mobile.screenshot({path:path.join(out,'mobile.png')});await mobile.close();
 // Direct image export must not inherit Image's ordinary 2048px cap.
 const native=await open();const nativeData=await native.evaluate(()=>{const a=__st;a.restoreGraph({nodes:[],links:[]});const n=a.createNode('stickerWorkshop',0,0);document.body.append(n.el);n.el.style.cssText='position:fixed;top:100px;left:10px;z-index:9999';const cv=document.createElement('canvas');cv.width=2304;cv.height=128;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,2304,128);g.fillStyle='#d32';g.fillRect(200,20,1800,80);return {id:n.id,png:cv.toDataURL()};});
 await native.locator('.st-tabpage input[type=file]').setInputFiles({name:'wide-original.png',mimeType:'image/png',buffer:Buffer.from(nativeData.png.split(',')[1],'base64')});await native.waitForFunction(()=>[...__st.nodes.values()].some(n=>n.type==='image'&&n.imgId!=null));
 const nativeSize=await native.evaluate(id=>{const a=__st,n=a.nodes.get(id),cv=a.stExportCanvas(n,1);return [cv.width,cv.height];},nativeData.id);assert.deepEqual(nativeSize,[2304,128]);
 for(const type of ['paste','drop']){const before=await native.evaluate(()=>[...__st.nodes.values()].find(n=>n.type==='image').imgId);await native.evaluate(({data,type})=>{const raw=atob(data.split(',')[1]),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),dt=new DataTransfer();dt.items.add(new File([bytes],'replaced.png',{type:'image/png'}));const event=type==='paste'?new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}):new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true});document.querySelector('.st-controls').dispatchEvent(event);},{data:nativeData.png,type});await native.waitForFunction(before=>[...__st.nodes.values()].find(n=>n.type==='image').imgId!==before,before);}
 const previewLimit=await native.evaluate(id=>{const a=__st;a.fast=true;a.markDirty(id);const t=performance.now(),r=a.evalNode(id);a.fast=false;return {width:r.w,height:r.h,ms:performance.now()-t};},nativeData.id);assert(previewLimit.width<=720);await native.close();
 assert.deepEqual(errors,[]);const report={...result,...integration,nativeSize,previewLimit,png:rgba,upload:true,pasteAndDrop:true,downstream:true,undoRedo:true,polygonAndFreeLasso:true,pointerLightFold:true,zoomAndPan:true,freshPageProjectReopen:true,mobileTabs:true,pageErrors:errors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await page.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
