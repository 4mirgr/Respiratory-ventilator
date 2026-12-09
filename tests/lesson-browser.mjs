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
    await page.locator('#device-settings-tab').click();
    await page.locator('#device-settings-view .page-select').selectOption('holds');
    await page.locator('#hold-expiratory').click();
    await page.locator('#tab-lesson').click();
    await page.locator('#practice-check').click();
    if(await page.locator('#practice-feedback').getAttribute('data-correct')!=='true')throw Error('Single correct setting rejected');
    await page.locator('#tab-simulator').click();
    await page.locator('#control-peep').evaluate(el=>{el.value='6';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#tab-lesson').click();
    await page.locator('#practice-check').click();
    if(await page.locator('#practice-feedback').getAttribute('data-correct')!=='false')throw Error('Extra control change accepted');
    if(!(await page.locator('#practice-feedback').textContent()).includes('PEEP')) throw Error('Feedback did not identify the extra pressure change');
    await page.locator('#practice-list button').nth(1).click();
    await page.locator('#practice-check').click();
    if(await page.locator('#practice-feedback').getAttribute('data-correct')!=='false')throw Error('Assessment accepted settings from a different case');
    const sizing=await page.evaluate(()=>({height:document.documentElement.scrollHeight,viewport:innerHeight,width:document.documentElement.scrollWidth,viewportWidth:innerWidth}));
    if(sizing.height>sizing.viewport+2||sizing.width>sizing.viewportWidth+2)throw Error('Body overflow '+JSON.stringify(sizing));
    await page.locator('#language-toggle').click();
    if(await page.locator('#lesson-assessment-tab').getAttribute('aria-pressed')!=='true')throw Error('Assessment pane lost on language switch');
    if(await page.locator('#practice-list button').count()!==4)throw Error('English challenges missing');
    async function checkCaseHandbook() {
      const expectedTitle = await page.locator('#resident-case-select option:checked').textContent();
      const reference = await page.locator('#resident-sources a').first().getAttribute('href');
      const pendingDownload = page.waitForEvent('download');
      await page.locator('#download-handbook').click();
      const file = await pendingDownload;
      const content = await readFile(await file.path(), 'utf8');
      if (!content.includes(expectedTitle) || !content.includes(reference)) throw Error('Export omits localized case or guideline link');
      await file.delete();
    }
    if (width === 390) await checkCaseHandbook();
    const cases = page.locator('#resident-case-select');
    if (await cases.locator('option').count() < 3) throw Error('Missing resident case choices');
    if (await page.locator('#resident-check').isVisible()) throw Error('Unstarted case can be graded');
    await page.locator('#resident-open-monitor').click();
    const submitBounds = await page.locator('#resident-submit-monitor').boundingBox();
    if (!submitBounds || submitBounds.x < 0 || submitBounds.x + submitBounds.width > width + 1 ||
        submitBounds.y < 0 || submitBounds.y + submitBounds.height > height + 1) throw Error('Monitor submit control clipped at ' + width + '×' + height + ': ' + JSON.stringify(submitBounds));
    const startingVolume = await page.locator('#control-vt').inputValue();
    await page.locator('#resident-submit-monitor').click();
    if (await page.locator('#resident-result').getAttribute('data-correct') !== 'false') throw Error('Unmodified resident case passed');
    if (!await page.locator('#resident-goals li[data-passed="false"]').count()) throw Error('Missing error-specific coaching');
    const beforeTranslation = await page.locator('#resident-goals').textContent();
    const sourceBeforeTranslation = await page.locator('#resident-sources a').first().textContent();
    await page.locator('#language-toggle').click();
    if (beforeTranslation === await page.locator('#resident-goals').textContent()) throw Error('Submitted feedback was not translated');
    if (sourceBeforeTranslation === await page.locator('#resident-sources a').first().textContent()) throw Error('Guideline source did not switch language');
    if (width === 390) await checkCaseHandbook();
    await page.locator('#resident-open-monitor').click();
    await page.locator('#control-vt').evaluate(el => {
      el.value = String(Number(el.value) - 5);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('#tab-lesson').click();
    await page.locator('#resident-open-monitor').click();
    if (Number(await page.locator('#control-vt').inputValue()) !== Number(startingVolume) - 5) throw Error('Continuing case reset settings');
    await page.locator('#control-vt').evaluate(el => {
      el.value = '360';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('#device-settings-tab').click();
    await page.locator('#device-settings-view .page-select').selectOption('holds');
    await page.locator('#hold-inspiratory').click();
    await page.locator('#device-settings-tab').click();
    await page.locator('#hold-clear').click();
    await page.locator('#resident-submit-monitor').click();
    if (await page.locator('#resident-result').getAttribute('data-correct') !== 'true') throw Error('Valid ARDS answer with released hold rejected');
    await page.locator('#resident-open-monitor').click();
    await page.locator('#control-rr').evaluate(el => {
      el.value = '22';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('#resident-submit-monitor').click();
    if (await page.locator('#resident-result').getAttribute('data-correct') !== 'false') throw Error('Accepted stale hold after settings change');
    await page.locator('#resident-open-monitor').click();
    await page.locator('#device-settings-tab').click();
    await page.locator('#device-settings-view .page-select').selectOption('settings');
    await page.locator('#case-select').selectOption('normal');
    await page.locator('#resident-submit-monitor').click();
    if (await page.locator('#resident-goals li').count() !== 1 || await page.locator('#resident-result').getAttribute('data-correct') !== 'false') throw Error('Wrong patient was graded as assigned');
    await page.locator('#resident-restart').click();
    if (await page.locator('#control-vt').inputValue() !== startingVolume) throw Error('Restart did not restore case settings');
    await page.locator('#tab-lesson').click();
    await cases.selectOption({ index: 1 });
    if (await page.locator('#resident-feedback').isVisible() || await page.locator('#resident-check').isVisible()) throw Error('Another case inherited a submission');
    if(errors.length)throw Error(errors.join('; '));
    console.log('PASS lessons, single-setting checks, resident case correction and holds, language parity and viewport '+width+'×'+height);
    await context.close();
  }
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
