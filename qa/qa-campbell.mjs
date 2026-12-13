import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import puppeteer from 'puppeteer-core';
const DIST = path.resolve('dist'); const PORT = 4402; const BASE = `http://localhost:${PORT}`;
const headers = {}; let inRoot = false;
for (const line of fs.readFileSync(path.join(DIST,'_headers'),'utf8').split('\n')) {
  if (/^\/\*\s*$/.test(line)) inRoot = true; else if (/^\//.test(line)) inRoot = false;
  else if (inRoot && /^\s+[^#]/.test(line)) { const i = line.indexOf(':'); if (i>0) headers[line.slice(0,i).trim()] = line.slice(i+1).trim(); } }
const MIME = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.ics':'text/calendar'};
const server = http.createServer((req,res)=>{ const p = decodeURIComponent(new URL(req.url,BASE).pathname); let f = path.join(DIST,p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f,'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404,headers); res.end('nf'); return; }
  res.writeHead(200,{...headers,'Content-Type':MIME[path.extname(f)]||'application/octet-stream'}); res.end(fs.readFileSync(f)); });
await new Promise(r=>server.listen(PORT,r));
const chromeDir = `${process.env.HOME}/.cache/puppeteer/chrome`;
const chrome = fs.readdirSync(chromeDir).map(d=>`${chromeDir}/${d}/chrome-linux64/chrome`).find(p=>fs.existsSync(p));
const browser = await puppeteer.launch({executablePath:chrome,headless:'new',args:['--no-sandbox']});
const page = await browser.newPage(); const errors = [];
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push(String(e)));
let pass=0,fail=0; const check=(n,c)=>{c?(pass++,console.log('PASS ',n)):(fail++,console.log('FAIL ',n))};
for (const w of [1280,390]) {
  await page.setViewport({width:w,height:1000});
  const resp = await page.goto(`${BASE}/district/campbell-county-school-district-1/`,{waitUntil:'networkidle0'});
  const t = await page.evaluate(()=>document.body.innerText);
  check(`@${w} campbell 200`, resp.status()===200);
  check(`@${w} first day Aug 19`, /Aug 19/.test(t));
  check(`@${w} spring Mar 22`, /Mar 22/.test(t));
  check(`@${w} last day May 25`, /May 25/.test(t));
  check(`@${w} no overflow`, await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
}
check('zero console/CSP errors', errors.length===0);
console.log(`Campbell QA: ${pass} passed, ${fail} failed`, errors);
await browser.close(); server.close(); process.exit(fail?1:0);
