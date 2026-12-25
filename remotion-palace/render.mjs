import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "path"; import fs from "fs";
// usage: node render.mjs <frameA> <frameB> <out.mp4>  (frameRange inclusive both ends)
const [a, b, out] = process.argv.slice(2);
if (a === undefined || b === undefined || !out) { console.error("usage: node render.mjs <a> <b> <out.mp4>"); process.exit(1); }
fs.mkdirSync(path.dirname(out), { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/sandboxes/palace-lentera/index.tsx"), publicDir: path.resolve("public") });
const opts = { serveUrl, id: "PalaceLentera", chromiumOptions: { gl: "swangle" }, timeoutInMilliseconds: 300000 };
const composition = await selectComposition(opts);
await renderMedia({ ...opts, composition, codec: "h264", outputLocation: out, frameRange: [Number(a), Number(b)], concurrency: 4, crf: 18, pixelFormat: "yuv420p", muted: true, onProgress: ({ progress }) => { if (Math.round(progress * 100) % 10 === 0) console.log("progress", Math.round(progress * 100)); } });
console.log("DONE", out, fs.statSync(out).size);
