import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(import.meta.dirname, '..');
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff'};
const server = createServer(async (req,res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/education/offline-lease') {res.writeHead(401,{'Content-Type':'application/json'});res.end('{"error":"sign_in_required"}');return;}
  if (!url.pathname.startsWith('/respiratory/ventilator/')) {res.writeHead(404);res.end();return;}
  const pathname = url.pathname.slice('/respiratory/ventilator/'.length) || 'index.html';
  const path = resolve(root, pathname);
  if (!path.startsWith(root+'/')) {res.writeHead(403);res.end();return;}
  try {const file=(await stat(path)).isDirectory()?resolve(path,'index.html'):path;const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(body);} catch {res.writeHead(404);res.end();}
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
try {
  for(const [width,height] of [[320,568],[390,844],[844,390],[1280,844]]) {
    const context=await browser.newContext({viewport:{width,height}});
    const page=await context.newPage();
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(origin+'/respiratory/ventilator/',{waitUntil:'domcontentloaded'});
    await page.locator('#tab-lesson').click();
    await page.locator('#lesson-reader .reading-chapter').waitFor();
    if(await page.locator('#lesson-reader details').count()<5)throw Error('Missing expandable lesson concepts');
    await page.locator('#lesson-chapter-nav button').nth(1).click();
    if(!await page.locator('#lesson-reader .concept-card').first().evaluate(el=>el.open))throw Error('Primary section not open');
    await page.locator('#lesson-assessment-tab').click();
    if(await page.locator('#lesson-reading').isVisible())throw Error('Reading pane leaked into assessment');
    if(await page.locator('#practice-list button').count()!==4)throw Error('Expected four simulator challenges');
    await page.locator('#practice-open-monitor').click();
    if(await page.locator('#simulator-view').isHidden())throw Error('Simulator did not open');
    await page.locator('#control-ie').evaluate(el=>{el.value='4';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#tab-lesson').click();
    await page.locator('#practice-check').click();
    if(await page.locator('#practice-feedback').getAttribute('data-correct')!=='true')throw Error('Single correct setting rejected');
    await page.locator('#tab-simulator').click();
    await page.locator('#control-peep').evaluate(el=>{el.value='6';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#tab-lesson').click();
    await page.locator('#practice-check').click();
    if(await page.locator('#practice-feedback').getAttribute('data-correct')!=='false')throw Error('Extra control change accepted');
    const sizing=await page.evaluate(()=>({height:document.documentElement.scrollHeight,viewport:innerHeight,width:document.documentElement.scrollWidth,viewportWidth:innerWidth}));
    if(sizing.height>sizing.viewport+2||sizing.width>sizing.viewportWidth+2)throw Error('Body overflow '+JSON.stringify(sizing));
    await page.locator('#language-toggle').click();
    if(await page.locator('#lesson-assessment-tab').getAttribute('aria-pressed')!=='true')throw Error('Assessment pane lost on language switch');
    if(await page.locator('#practice-list button').count()!==4)throw Error('English challenges missing');
    if(errors.length)throw Error(errors.join('; '));
    console.log('PASS lesson reading, separate assessment, single-variable simulator challenge, EN parity and viewport '+width+'×'+height);
    await context.close();
  }
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
