#!/usr/bin/env node
// Capture satu segmen frame [START_FRAME, END_FRAME) dari adegan
// kontrak __ready/__seek, pipe PNG ke ffmpeg -> MP4 segmen bisu.
// Env: PAGE (path html), START_FRAME, END_FRAME, OUT_SEG (path mp4),
//      FPS (default 30), WIDTH/HEIGHT (default 1080/1920).
// Tiap job matrix menjalankan ini untuk babnya sendiri di runner
// terpisah, jadi CPU tiap segmen sama besar dan jalan bersamaan.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const PAGE = process.env.PAGE;
const START = parseInt(process.env.START_FRAME, 10);
const END = parseInt(process.env.END_FRAME, 10);
const OUT = process.env.OUT_SEG;
const FPS = parseInt(process.env.FPS || '30', 10);
const W = parseInt(process.env.WIDTH || '1080', 10);
const H = parseInt(process.env.HEIGHT || '1920', 10);
if (!PAGE || !OUT || !(END > START >= 0)) {
  console.error('Env wajib: PAGE, START_FRAME, END_FRAME, OUT_SEG');
  process.exit(2);
}

const ff = spawn('ffmpeg', [
  '-y', '-v', 'error',
  '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16',
  '-pix_fmt', 'yuv420p', '-r', String(FPS),
  OUT,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const ffDone = new Promise((res, rej) => {
  ff.on('error', rej);
  ff.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exit ${code}`))));
});

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => { console.error('pageerror:', e.message); process.exitCode = 1; });
  await page.goto('file://' + resolve(PAGE));
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  for (let f = START; f < END; f++) {
    await page.evaluate((t) => window.__seek(t), f / FPS);
    const png = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - START) % 60 === 0) console.log(`frame ${f}/${END}`);
  }
} finally {
  await browser.close();
  ff.stdin.end();
}
await ffDone;
console.log(`segmen selesai: ${OUT} frame ${START}-${END}`);
