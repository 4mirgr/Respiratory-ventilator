import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { webcrypto } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '');
const pair = await webcrypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
const jwk = await webcrypto.subtle.exportKey('jwk',pair.publicKey);
const b64 = value => Buffer.from(value).toString('base64url');
let scope='full';
let leaseSeconds=3600;
let leaseStatus=200;
async function token() {
 const now=Math.floor(Date.now()/1000);
 const payload={v:1,module:'ventilator',sub:'11111111-2222-4333-8444-555555555555',scope,issuedAt:now,expiresAt:now+leaseSeconds,renewBy:now+leaseSeconds};
 const signed=b64(JSON.stringify({alg:'ES256',typ:'JWT'}))+'.'+b64(JSON.stringify(payload));
 const sig=await webcrypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},pair.privateKey,new TextEncoder().encode(signed));
 return signed+'.'+b64(sig);
}
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/education/offline-lease') {res.writeHead(leaseStatus,{'Content-Type':'application/json','Cache-Control':'private,no-store'});res.end(leaseStatus===200?JSON.stringify({lease:await token()}):JSON.stringify({error:'sign_in_required'}));return;}
 if(!url.pathname.startsWith('/respiratory/ventilator/')) {res.writeHead(404);res.end();return;}
 const name=url.pathname.slice('/respiratory/ventilator/'.length)||'index.html';
 const path=resolve(root,name);
 if(!path.startsWith(root+'/')) {res.writeHead(403);res.end();return;}
 try {
  let body=await readFile(path);
  if(name==='offline-access.js') {
   body=Buffer.from(body.toString().replace('yevVJdpTg7kUZKQBSIz8Xd_g7rtV5NiM6cEgUhNCUN0',jwk.x).replace('aDCHaUryD_KZaS-2wvWqHHWu1d8_g5EdAxOYGOZkIt0',jwk.y));
  }
  res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'private,no-store'});res.end(body);
 } catch {res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try {
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/respiratory/ventilator/',{waitUntil:'networkidle'});
 await page.locator('#device-settings-tab').click();
 await page.locator('#device-settings-view .page-select').selectOption('offline');
 await page.locator('#offline-status').filter({hasText:/دسترسی کامل آفلاین/}).waitFor({timeout:25000});
 await context.setOffline(true);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#simulator-title').waitFor();
 if(await page.locator('#offline-lock').isVisible())throw Error('offline lock showed for valid full lease');
 if(errors.length)throw Error(errors.join(';'));
 console.log('PASS signed full lease: offline reload renders simulator');
 await context.setOffline(false);
 leaseStatus=401;
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#device-settings-tab').click();
 await page.locator('#device-settings-view .page-select').selectOption('offline');
 await page.locator('#offline-status').filter({hasText:/برای آماده شدن آفلاین/}).waitFor({timeout:10000});
 await context.setOffline(true);
 await page.reload({waitUntil:'domcontentloaded'});
 if(!await page.getByRole('heading',{name:'دسترسی آفلاین پایان یافته است'}).isVisible())throw Error('401 did not revoke cached offline access');
 console.log('PASS explicit 401: old full lease revoked');
 await context.close();
 leaseStatus=200;
 const clearing=await browser.newContext({viewport:{width:390,height:844}});
 const clearPage=await clearing.newPage();
 await clearPage.goto(origin+'/respiratory/ventilator/',{waitUntil:'networkidle'});
 await clearPage.locator('#device-settings-tab').click();
 await clearPage.locator('#device-settings-view .page-select').selectOption('offline');
 await clearPage.locator('#offline-status').filter({hasText:/دسترسی کامل آفلاین/}).waitFor({timeout:25000});
 await clearPage.locator('#offline-clear').click();
 await clearPage.locator('#offline-status').filter({hasText:/برای آماده شدن آفلاین/}).waitFor({timeout:10000});
 await clearing.setOffline(true);
 await clearPage.reload({waitUntil:'domcontentloaded'});
 if(!await clearPage.getByRole('heading',{name:'دسترسی آفلاین پایان یافته است'}).isVisible())throw Error('offline lock missing after local clear');
 console.log('PASS cleared lease: offline reload locked');
 await clearing.close();
 const switching=await browser.newContext({viewport:{width:390,height:844}});
 const switched=await switching.newPage();
 await switched.goto(origin+'/respiratory/ventilator/',{waitUntil:'networkidle'});
 await switched.locator('#device-settings-tab').click();
 await switched.locator('#device-settings-view .page-select').selectOption('offline');
 await switched.locator('#offline-status').filter({hasText:/دسترسی کامل آفلاین/}).waitFor({timeout:25000});
 const ack=await switched.evaluate(async()=>{
  const registration=await navigator.serviceWorker.ready;
  return new Promise(resolve=>{
   const channel=new MessageChannel();
   channel.port1.onmessage=event=>resolve(event.data);
   registration.active.postMessage({type:'SYNC_SUBJECT',subject:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'},[channel.port2]);
  });
 });
 if(ack.type!=='SUBJECT_SYNCED')throw Error('account-switch acknowledgement missing');
 await switching.setOffline(true);
 await switched.reload({waitUntil:'domcontentloaded'});
 if(!await switched.getByRole('heading',{name:'دسترسی آفلاین پایان یافته است'}).isVisible())throw Error('old owner lease survived account switch');
 console.log('PASS account switch: prior lease and cached files removed');
 await switching.close();
 scope='free';
 const other=await browser.newContext({viewport:{width:390,height:844}});
 const free=await other.newPage();
 await free.goto(origin+'/respiratory/ventilator/',{waitUntil:'networkidle'});
 await free.locator('#device-settings-tab').click();
 await free.locator('#device-settings-view .page-select').selectOption('offline');
 await free.locator('#offline-status').filter({hasText:/فعلا دسترسی آفلاین/}).waitFor({timeout:25000});
 await other.setOffline(true);
 await free.reload({waitUntil:'domcontentloaded'});
 if(!await free.getByRole('heading',{name:'دسترسی آفلاین پایان یافته است'}).isVisible())throw Error('free lease unlocked offline app');
 console.log('PASS free lease: no offline app cache');
 await other.close();
 scope='full';
 leaseSeconds=15;
 const expiring=await browser.newContext({viewport:{width:390,height:844}});
 const expiringPage=await expiring.newPage();
 await expiringPage.goto(origin+'/respiratory/ventilator/',{waitUntil:'networkidle'});
 await expiringPage.locator('#device-settings-tab').click();
 await expiringPage.locator('#device-settings-view .page-select').selectOption('offline');
 await expiringPage.locator('#offline-status').filter({hasText:/دسترسی کامل آفلاین/}).waitFor({timeout:25000});
 await expiring.setOffline(true);
 await expiringPage.locator('#offline-lock-title').waitFor({state:'visible',timeout:20000});
 console.log('PASS signed lease expiry: already-open offline app locked');
 await expiring.close();
} finally {await browser.close();server.close();}
