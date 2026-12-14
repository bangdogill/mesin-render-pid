// Render frame-per-frame: Playwright potret scene, FFmpeg rakit jadi MP4.
// Pakai: node scripts/capture.mjs <threejs|gsap>
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const engine = process.argv[2];
if (!['threejs','gsap'].includes(engine)) { console.error('mesin: threejs|gsap'); process.exit(1); }
const W=1080,H=1920,FPS=30,DUR=3,FRAMES=FPS*DUR;
const root = process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'};
const server=http.createServer((req,res)=>{
  const p=path.join(root,decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,d)=>{ if(e){res.writeHead(404);res.end();} else {res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(d);} });
});
await new Promise(r=>server.listen(0,r));
const port=server.address().port;
fs.mkdirSync('out',{recursive:true});
const ff=spawn('ffmpeg',['-y','-f','image2pipe','-framerate',String(FPS),'-i','-',
  '-c:v','libx264','-pix_fmt','yuv420p','-r',String(FPS),`out/${engine}.mp4`],{stdio:['pipe','inherit','inherit']});
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:W,height:H}});
await page.goto(`http://127.0.0.1:${port}/engines/${engine}/index.html`);
await page.waitForFunction(()=>window.__ready===true,{timeout:30000});
for(let f=0;f<FRAMES;f++){
  await page.evaluate(t=>window.__seek(t),f/FPS);
  const shot=await page.screenshot({type:'png'});
  if(!ff.stdin.write(shot)) await new Promise(r=>ff.stdin.once('drain',r));
}
ff.stdin.end();
await new Promise((res,rej)=>ff.on('close',c=>c===0?res():rej(new Error('ffmpeg '+c))));
await browser.close(); server.close();
console.log('OK out/'+engine+'.mp4');
