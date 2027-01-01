import { readFile, readdir, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { areas, cities, rivers } from '../public/atlas.js';
import { terrain } from './reference.js';
import { compareSheet } from './sheet-mask.js';
import { registration, cityChecks, reliefChecks, riverChecks, edgeChecks, associationChecks, localBuzauChecks, sieuChecks, flankChecks } from './register.js';

for (const [name, checks] of Object.entries({cities:cityChecks,rivers:riverChecks,Șieu:sieuChecks,relief:reliefChecks,borders:edgeChecks,associations:associationChecks})) {
  const distances = checks.map(c => c.distance).sort((a,b)=>a-b);
  console.log(`${name}: ${checks.length} samples; median ${distances[Math.floor(checks.length/2)].toFixed(1)}, max ${distances.at(-1).toFixed(1)} sheet-1 px`);
  for (const check of checks) if (check.distance > (name==='relief' ? 0 : 8)) {
    console.log(check.name, check.p?.join() ?? `${Math.round(check.x)},${Math.round(check.y)}`,
      check.actual ?? '', check.distance.toFixed(1));
  }
}

for (const sample of localBuzauChecks) console.log(`${sample.name} to Buzău course on sheet 2: ${sample.distance.toFixed(1)} sheet-2 px`);
console.log(`Opposite-side probes: ${flankChecks.filter(c=>c.expectedInside===c.inside).length}/${flankChecks.length}`);

// Optional local proof sheets. JPEGs are neither packaged nor served by the app.
const directory = process.argv[2];
if (directory) {
  const { chromium } = await import('playwright');
  const files = await readdir(directory);
  await mkdir('.checks', {recursive:true});
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || (process.platform==='win32'?'msedge':undefined)});
  try {
    const page = await browser.newPage();
    for (const sheet of [1,2,3,4,'physical']) {
      const filename = files.find(f => sheet==='physical' ? f.endsWith('09.34.40.jpeg') : f.endsWith(`(${sheet}).jpeg`));
      if (!filename) throw Error(`Missing reference ${sheet} in ${directory}`);
      const jpeg = await readFile(join(directory, filename),'base64');
      const {sx,sy,tx,ty} = registration(sheet);
      if (sheet===4) {
        const rows = await page.evaluate(compareSheet,{jpeg,terrain,areas,sx,sy,tx,ty});
        const ids = rows.flatMap(r=>r.components);
        const total = rows.reduce((sum,r)=>sum+r.pixels,0);
        const matched = rows.reduce((sum,r)=>sum+r.matched,0);
        console.log(`Sheet 4: ${matched}/${total} connected-paper pixels inside the matching registered polygons`);
        for (const r of rows) console.log(`${r.name}: ${(r.matched/r.pixels*100).toFixed(1)}% of ${r.pixels}`);
        if (new Set(ids).size!==ids.length || rows.some(r=>!r.pixels)) throw Error('Check ambiguous sheet 4 components');
      }
      await page.evaluate(async ({jpeg,sheet,sx,sy,tx,ty,areas,cities,rivers}) => {
        const img = new Image();
        img.src = `data:image/jpeg;base64,${jpeg}`;
        await img.decode();
        const canvas = document.createElement('canvas');
        document.body.replaceChildren(canvas);
        canvas.width = img.width; canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img,0,0);
        ctx.setTransform(1/sx,0,0,1/sy,-tx/sx,-ty/sy);
        ctx.globalAlpha = .74;
        function stroke(line, colour) {
          ctx.strokeStyle = colour; ctx.beginPath();
          for(const [x,y] of line) ctx.lineTo(x,y);
          ctx.stroke();
        }
        if (sheet===3 || sheet===4 || sheet==='physical') {
          ctx.lineWidth = sheet==='physical' ? 1.8 : 1;
          for (const a of areas) for (const polygon of a.polygons) stroke([...polygon,polygon[0]],sheet==='physical'?'#562f89':'#dd273b');
        }
        if (sheet===1 || sheet===2 || sheet==='physical') {
          ctx.lineWidth = 1.6;
          for (const r of rivers) for (const line of r.paths) stroke(line,'#028070');
          for (const c of cities) {
            ctx.beginPath(); ctx.arc(c.x,c.y,4,0,Math.PI*2);
            ctx.strokeStyle='#d80033'; ctx.stroke();
          }
        }
      }, {jpeg,sheet,sx,sy,tx,ty,areas,cities,rivers});
      await page.locator('canvas').screenshot({path:`.checks/reference-${sheet}.png`});
    }
  } finally { await browser.close(); }
}
