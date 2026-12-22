// Render frame-per-frame: Playwright potret scene, FFmpeg rakit jadi MP4.
// Pakai: node scripts/capture.mjs <threejs|gsap>
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const engine = process.argv[2];
if (!['threejs','gsap'].includes(engine)) { console.error('mesin: threejs|gsap'); process.exit(1); }
const W=1080,H=1920,FPS=30,DUR=Number(process.env.DUR||3),FRAMES=Math.round(FPS*DUR);
const PAGE=process.env.PAGE||`engines/${engine}/index.html`;
const OUT=process.env.OUT||engine;
const root = process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.vrm':'model/gltf-binary','.vrma':'model/gltf-binary','.png':'image/png'};
const server=http.createServer((req,res)=>{
  const p=path.join(root,decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,d)=>{ if(e){res.writeHead(404);res.end();} else {res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(d);} });
});
await new Promise(r=>server.listen(0,r));
const port=server.address().port;
fs.mkdirSync('out',{recursive:true});
const ff=spawn('ffmpeg',['-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(FPS),'-i','-',
  '-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-r',String(FPS),`out/${OUT}.mp4`],{stdio:['pipe','inherit','inherit']});
let ffError=null;
ff.on('error',e=>{ ffError=e; });
ff.stdin.on('error',e=>{ ffError=ffError||e; });
const ffDone=new Promise((res,rej)=>ff.on('close',c=>c===0?res():rej(new Error('ffmpeg exit '+c))));
ffDone.catch(()=>{}); // ditangani di bawah, jangan unhandled rejection
let browser;
try {
  // Flag SwiftShader CPU (kiriman Hendra 22 Des 2026, teruji benchmark):
  // paksa WebGL ANGLE/SwiftShader, anti crash /dev/shm, matikan background.
  browser=await chromium.launch({args:[
    '--use-gl=angle','--use-angle=swiftshader-webgl',
    '--enable-unsafe-swiftshader','--ignore-gpu-blocklist',
    '--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding','--disable-extensions','--mute-audio',
  ]});
  const page=await browser.newPage({viewport:{width:W,height:H}});
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>console.error('pageerror:',e.message));
  page.on('console',m=>{ if(m.type()==='error') console.error('console:',m.text()); });
  await page.goto(`http://127.0.0.1:${port}/${PAGE}`,{timeout:60000});
  await page.waitForFunction(()=>window.__ready===true,{timeout:120000});
  console.log(`capture ${engine}: ${FRAMES} frame`);
  for(let f=0;f<FRAMES;f++){
    if(ffError) throw ffError;
    // PENTING: bungkus __seek dalam blok supaya nilai baliknya undefined.
    // GSAP __seek mengembalikan timeline (objek sirkular raksasa); kalau
    // evaluate mencoba menserialisasi nilai itu, capture nyangkut selamanya
    // tanpa error (log berhenti sesudah banner ffmpeg).
    await page.evaluate(t=>{ window.__seek(t); },f/FPS);
    const shot=await page.screenshot({type:'jpeg',quality:88,timeout:30000});
    if(!ff.stdin.write(shot)) await new Promise(r=>ff.stdin.once('drain',r));
    if((f+1)%30===0) console.log(`frame ${f+1}/${FRAMES}`);
  }
  ff.stdin.end();
  await ffDone;
  console.log('OK out/'+OUT+'.mp4');
} catch(e) {
  console.error('capture gagal:',e.message);
  try{ ff.stdin.destroy(); }catch{}
  ff.kill('SIGKILL');
  process.exitCode=1;
} finally {
  if(browser) await browser.close().catch(()=>{});
  server.close();
}
