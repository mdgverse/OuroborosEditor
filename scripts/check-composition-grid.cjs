/* Optional real Chromium integration check. Dependencies remain outside Git.
   EDITOR_PLAYWRIGHT=/path/to/playwright-core
   EDITOR_CHROMIUM=/path/to/@sparticuz/chromium/build/index.js
   Uses response-only test hooks; no test API ships in the editor. */
const fs = require('node:fs'), assert = require('node:assert/strict');
const { chromium } = require(process.env.EDITOR_PLAYWRIGHT || 'playwright-core');
const ch = require(process.env.EDITOR_CHROMIUM || '@sparticuz/chromium');
(async () => {
  const Chromium = ch.default || ch;
  const browser = await chromium.launch({ executablePath: await Chromium.executablePath(), args: Chromium.args, headless: true });
  try {
    const source = fs.readFileSync('index.html', 'utf8').replace('\nitInit();', `
window.__gridTest={ssClose,createNode,restoreGraph,serialize,commit,undo,redo,evalNode,readResult,connect,drawPreview,layerList,onXfDown,onXfMove,onXfUp,
get grid(){return compositionGrid},set grid(v){compositionGrid=cgNormalize(v)},get nodes(){return nodes},set preview(v){previewId=v},get frame(){return xfFrame},pv};
itInit();`);
    for (const mobile of [false, true]) {
      const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 }, hasTouch: mobile, isMobile: mobile });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', route => route.request().url() === 'http://editor.test/' ? route.fulfill({ contentType: 'text/html', body: source }) : route.abort());
      await page.goto('http://editor.test/'); await page.waitForFunction(() => !!window.__gridTest);
      await page.evaluate(() => window.__gridTest.ssClose());
      for(const dialog of await page.locator('.xdlg-back').all()){const cancel=dialog.getByRole('button',{name:/^(Cancel|Close|Manter meus dados)$/});if(await cancel.count())await cancel.first().click();else console.log('Startup dialog:',await dialog.innerText());}
      if (mobile) await page.locator('#mGoPreview').tap();
      const report = await page.evaluate(() => {
        const a = window.__gridTest, check = (v, msg) => { if (!v) throw Error(msg); };
        a.restoreGraph({ nodes: [], links: [] });
        check(!a.grid.visible && !a.grid.snap, 'legacy project defaults');
        const f = a.createNode('fill', 0, 0, { params: { fw: 400, fh: 300 } });
        a.grid = { visible: true, snap: true, columns: 4, rows: 4, margin: 0, gutter: 0 };
        a.preview = f.id; a.drawPreview(a.evalNode(f.id), false); a.commit();
        const saved = a.serialize(); a.grid = {}; a.restoreGraph(JSON.parse(saved));
        check(a.grid.visible && a.grid.snap && a.grid.columns === 4, 'save/load');
        const paintHash = id => { const r = a.evalNode(id), c = a.readResult(r); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (const v of d) h = (h * 31 + v) | 0; return h; };
        const hash = paintHash(f.id); a.grid = { ...a.grid, visible: false }; check(paintHash(f.id) === hash, 'guides excluded from rendered image');
        a.grid = { ...a.grid, visible: true }; a.drawPreview(a.evalNode(f.id), false);
        check(document.querySelector('.composition-grid').style.display !== 'none', 'overlay visible');
        a.drawPreview(a.evalNode(f.id), true); check(document.querySelector('.composition-grid').style.display === 'none', 'output-only view');
        const moves = [];
        for (const type of ['fill', 'image', 'text', 'transform', 'layers']) {
          const n = type === 'fill' ? a.nodes.get(f.id) : a.createNode(type, 300, 0);
          if (type !== 'fill' && type !== 'image') a.connect(f.id, n.id, 0);
          if (type === 'layers') n.ui.layerSel = 0;
          for (const zoom of [.5, 1, 3]) {
            a.pv.zoom = zoom; a.pv.panX = 17; a.pv.panY = -11;
            a.preview = n.id; a.drawPreview(a.evalNode(n.id), false);
            const g = a.frame._geo, layer = g.mode === 'layer';
            const x = layer ? g.px : g.cx, y = layer ? g.py : g.cy;
            const oldCapture = a.frame.setPointerCapture; a.frame.setPointerCapture = () => {};
            try {
              a.onXfDown({ button: 0, target: a.frame, clientX: x, clientY: y, pointerId: 1, preventDefault() {}, stopPropagation() {} });
              a.onXfMove({ clientX: x + (g.ox + g.dwc * .75 - x) + 2, clientY: y + (g.oy + g.dhc * .75 - y) + 2 });
              a.onXfUp();
            } finally { a.frame.setPointerCapture = oldCapture; }
            a.drawPreview(a.evalNode(n.id), false);
            const end = a.frame._geo;
            check(Math.abs((layer ? end.px : end.cx) - (g.ox + g.dwc * .75)) < .05, type + ' X snap at ' + zoom);
            check(Math.abs((layer ? end.py : end.cy) - (g.oy + g.dhc * .75)) < .05, type + ' Y snap at ' + zoom);
            moves.push(type + '@' + zoom);
          }
        }
        const project = a.serialize(); a.restoreGraph(JSON.parse(project));
        check(JSON.stringify(JSON.parse(a.serialize()).nodes.map(n => n.tf)) === JSON.stringify(JSON.parse(project).nodes.map(n => n.tf)), 'positions roundtrip');
        const before = a.grid.columns; a.commit(); a.grid = { ...a.grid, columns: 9 }; a.commit(); a.undo(); check(a.grid.columns === before, 'undo settings'); a.redo(); check(a.grid.columns === 9, 'redo settings');
        a.pv.zoom = 1; a.pv.panX = 0; a.pv.panY = 0;
        return { moves, persistence: true, history: true, exportIsolation: true };
      });
      const drag = await page.evaluate(() => {
        const a=window.__gridTest,n=[...a.nodes.values()].find(n=>n.type==='fill');
        n.tf={...n.tf,'loc.x':0,'loc.y':0};a.grid={...a.grid,visible:true,snap:true,columns:4,rows:4,margin:0,gutter:0};a.preview=n.id;a.drawPreview(a.evalNode(n.id),false);
        a.commit();const g=a.frame._geo;return {x:g.cx,y:g.cy,tx:g.ox+g.dwc*.75,ty:g.oy+g.dhc*.75};
      });
      if(mobile){const session=await page.context().newCDPSession(page);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:drag.x,y:drag.y}]});await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:drag.tx+2,y:drag.ty+2}]});await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();}
      else {await page.mouse.move(drag.x,drag.y);await page.mouse.down();await page.mouse.move(drag.tx+2,drag.ty+2);await page.mouse.up();}
      const end=await page.evaluate(()=>{const a=window.__gridTest;a.drawPreview(a.evalNode(a.frame._geo.node),false);return {x:a.frame._geo.cx,y:a.frame._geo.cy};});
      assert(Math.abs(end.x-drag.tx)<.1 && Math.abs(end.y-drag.ty)<.1,'real pointer/touch snap');report.pointerDrag=true;
      await page.evaluate(()=>{const a=window.__gridTest,id=a.frame._geo.node;a.undo();if(Math.abs(Number(a.nodes.get(id).tf?.['loc.x'])||0)>.001)throw Error('undo position');a.redo();if(Math.abs(Number(a.nodes.get(id).tf?.['loc.x'])||0)<1)throw Error('redo position');});
      report.positionHistory=true;
      // Exercise the actual compact panel with mouse / emulated touch, not force-clicks.
      if (mobile) await page.locator('#mGoPreview').tap();
      const button = page.locator('#btnCompositionGrid');
      if (mobile) await button.tap(); else await button.click();
      const panel = page.locator('.composition-grid-panel');
      assert(await panel.isVisible());
      const box = await panel.boundingBox(); assert(box.x >= 0 && box.x + box.width <= (mobile ? 390 : 1280));
      const input = panel.locator('input[type=checkbox]').first();
      if (mobile) await input.tap(); else await input.click();
      assert.equal(await page.evaluate(() => window.__gridTest.grid.visible), false);
      await panel.locator('select').selectOption('Isometric');
      assert(await panel.locator('label').filter({ hasText: 'Spacing (pt)' }).isVisible());
      assert(!(await panel.locator('label').filter({ hasText: 'Columns / Radial' }).isVisible()));
      const close = panel.getByRole('button', { name: 'Close', exact: true });
      if (mobile) await close.tap(); else await close.click();
      assert.equal(await panel.count(), 0); assert.deepEqual(errors, []);
      console.log(JSON.stringify({ layout: mobile ? '390px touch emulation' : 'desktop', ...report, panel: true, pageErrors: errors }));
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
