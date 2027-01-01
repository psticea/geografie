import assert from 'node:assert/strict';
import test from 'node:test';
import { areas, cities, rivers } from '../public/atlas.js';
import { contains } from '../public/relief.js';
import { registration, cityChecks, riverChecks, reliefChecks, edgeChecks, associationChecks, localBuzauChecks, sieuChecks, flankChecks } from './register.js';

function within(checks, limit) {
  for (const c of checks) assert.ok(c.distance <= limit,
    `${c.name} near ${c.p ?? [c.x,c.y]}: ${c.distance.toFixed(1)} sheet-1 px (limit ${limit})`);
}

test('register all towns against sheet 2, preserving neighbouring bearings and distances', () => {
  within(cityChecks,15);
  for (const [i,a] of cityChecks.entries()) {
    for (const b of cityChecks.slice(i+1)) {
      const x = a.x-b.x, y = a.y-b.y, gap = Math.hypot(x,y);
      if (gap > 65) continue;
      const dx = x+a.dx-b.dx, dy = y+a.dy-b.dy, ratio = Math.hypot(dx,dy)/gap;
      const label = `${a.name} vs ${b.name}`;
      assert.ok(ratio >= .7 && ratio <= 1.32, label);
      if (Math.abs(x)>5) assert.equal(Math.sign(dx),Math.sign(x),label);
      if (Math.abs(y)>5) assert.equal(Math.sign(dy),Math.sign(y),label);
    }
  }
});

test('source, bends and mouth samples from sheet 1; Danube junctions in downstream order', () => {
  within(riverChecks,8);
  within(sieuChecks,15);
  // Use sheet 2's own blue river line where the two editions disagree.
  within(associationChecks.filter(c=>!c.name.endsWith('–Buzău')),24);
  for (const c of localBuzauChecks) assert.ok(c.distance < 10, `${c.name}: ${c.distance} sheet-2 pixels`);
  const lines = name => rivers.find(r => r.name===name).paths;
  const [danube,west,tulcea] = lines('Dunărea');
  const city = name => cities.find(c => c.name === name);
  const on = (line,[x,y]) => line.findIndex(([u,v]) => x===u && y===v);
  const siret = on(danube,lines('Siret')[0].at(-1)), prut = on(danube,lines('Prut')[0].at(-1));
  const galați = city('Galați'), brăila = city('Brăila');
  const port = on(danube,[galați.x,galați.y]);
  assert.ok(0 < siret && siret < port && port < prut);
  assert.ok(on(west,[brăila.x,brăila.y]) >= 0);
  assert.ok(on(danube,west.at(-1)) < siret && on(danube,west.at(-1)) > 0);
  assert.deepEqual(tulcea[0],danube.at(-1));
  assert.deepEqual(lines('Brațul Chilia')[0][0],tulcea[0]);
  for (const arm of ['Brațul Sulina','Brațul Sfântu Gheorghe']) assert.deepEqual(lines(arm)[0][0],tulcea.at(-1));
  const delta = areas.find(a=>a.name==='Delta Dunării');
  for (const c of [galați,brăila]) assert.ok(!contains(delta.polygons[0],c.x,c.y));
});

test('sheet 4 interiors and border traces; independent exam 15/16 and corridor checks', () => {
  within(reliefChecks,0);
  within(edgeChecks,15);
  for (const c of flankChecks) assert.equal(c.inside,c.expectedInside,`${c.name} ${c.p}`);
  function owner(x,y) {
    return areas.find(a => a.polygons.some(p => contains(p,x,y)))?.name;
  }
  const exam = registration(3);
  for (const [x,y] of [[578,564],[609,593],[575,560]]) assert.equal(owner(x,y),'Podișul Getic');
  for (const [x,y] of [[200,585],[215,590],[235,610]]) assert.equal(owner(x,y),'Munții Banatului');
  assert.equal(owner(250,483),'Dealurile Banatului');
  assert.notEqual(owner(783,310),'Câmpia Buzău-Siret');
  assert.notEqual(owner(...registration(4).project(786,432)),'Delta Dunării');
  for (const p of [[484,265],[507,243],[521,285]]) assert.equal(owner(...exam.project(...p)),'Câmpia Transilvaniei');
  assert.notEqual(owner(...exam.project(540,269)),'Câmpia Transilvaniei');
  assert.notEqual(owner(...exam.project(348,407)),'Podișul Târnavelor');
  assert.equal(owner(...exam.project(300,118)),'Câmpia Someșului');
  for (const [name,expected] of [['Oradea','Câmpia Crișurilor'],['Caracal','Câmpia Olteniei'],
    ['Craiova','Câmpia Olteniei'],['Mediaș','Podișul Târnavelor'],['Bistrița',undefined]]) {
    const c = cities.find(item => item.name===name);
    assert.equal(owner(c.x,c.y), expected, name);
  }
});
