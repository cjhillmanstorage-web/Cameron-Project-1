// Builds web/dist/riftwalkers.html: the browser version, one self-contained page.
// usage: node scripts/build-web.js  (needs esbuild: npx esbuild or npm i -D esbuild)
import fs from 'node:fs';
import { build } from 'esbuild';

const out = await build({ entryPoints: ['web/ui.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2020' });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync('web/index.template.html', 'utf8').replace('/*BUNDLE*/', () => js);
fs.mkdirSync('web/dist', { recursive: true });
fs.writeFileSync('web/dist/riftwalkers.html', html);
console.log(`web/dist/riftwalkers.html — ${(html.length / 1024).toFixed(0)} KB`);
