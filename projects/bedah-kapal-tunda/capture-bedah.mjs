// Capture deterministik /bedah kapal tunda 1280x720 30fps untuk GitHub Actions.
// Env: START, END (rentang frame), OUT (nama mp4 chunk)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const W = 1280, H = 720, FPS = 30, T = 61;
const START = parseInt(process.env.START || '0');
const END = parseInt(process.env.END || String(T * FPS));
const OUT = process.env.OUT || 'chunk.mp4';
const root = process.cwd();
const mime = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png'};
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => {
    if (e) { res.writeHead(404); res.end(); }
    else { res.writeHead(200, {'Content-Type': mime[path.extname(p)] || 'application/octet-stream'}); res.end(d); }
  });
});
await new Promise(r => server.listen(0, r));
const port = server.address().port;
const ff = spawn('ffmpeg', ['-y','-v','error','-f','image2pipe','-vcodec','mjpeg','-framerate',String(FPS),'-i','-',
  '-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-r',String(FPS),OUT],
  {stdio:['pipe','inherit','inherit']});
const ffDone = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg exit ' + c))));
const browser = await chromium.launch({args:[
  '--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist','--no-sandbox','--disable-dev-shm-usage']});
const page = await browser.newPage({viewport:{width:W,height:H}});
page.on('pageerror', e => console.log('PAGEERROR', e.message));
await page.goto(`http://127.0.0.1:${port}/projects/bedah-kapal-tunda/index.html`);
await page.waitForFunction(() => window.__ready, null, {timeout:90000});
const t0 = Date.now();
for (let f = START; f < END; f++) {
  await page.evaluate(([t, T]) => window.__setTime(t, T), [f / FPS, T]);
  const buf = await page.screenshot({type:'jpeg', quality:92});
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (f % 60 === 0) console.log('frame', f, '/', END, ((Date.now()-t0)/1000).toFixed(0) + 's');
}
ff.stdin.end();
await ffDone;
await browser.close();
server.close();
console.log('DONE', START, END, ((Date.now()-t0)/1000).toFixed(1) + 's');
