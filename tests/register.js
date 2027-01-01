import { controls, courses, settlements, terrain, edges, easternArm, buzauOnCitySheet, sieuOnCitySheet, flanks } from './reference.js';
import { areas, cities, rivers } from '../public/atlas.js';
import { contains } from '../public/relief.js';

// The scanned outlines have different longitudinal and latitudinal scales.
// Fit those separately, keeping north vertical, before measuring any feature.
function fit(pairs, axis) {
  const mean = i => pairs.reduce((total, p) => total + p[i], 0) / pairs.length;
  const x = mean(axis), y = mean(axis + 2);
  const m = pairs.reduce((s,p) => s + (p[axis]-x)*(p[axis+2]-y), 0) /
    pairs.reduce((s,p) => s + (p[axis]-x)**2, 0);
  return [m, y - m*x];
}

export function registration(sheet) {
  const pairs = controls[sheet];
  const [sx,tx] = pairs ? fit(pairs,0) : [1,0];
  const [sy,ty] = pairs ? fit(pairs,1) : [1,0];
  return { sx, tx, sy, ty, project: (x,y) => [sx*x+tx,sy*y+ty] };
}

function error([x,y], line) {
  let best = Infinity;
  for (let i=1; i<line.length; i++) {
    const [u,v] = line[i-1], a = line[i][0]-u, b = line[i][1]-v;
    const t = Math.min(1,Math.max(0,((x-u)*a+(y-v)*b)/(a*a+b*b)));
    best = Math.min(best,Math.hypot(x-u-t*a,y-v-t*b));
  }
  return best;
}

export const cityChecks = settlements.map(([name,u,v]) => {
  const f = cities.find(c => c.name === name);
  const [x,y] = registration(2).project(u,v);
  return { name, x, y, dx:f.x-x, dy:f.y-y, distance:Math.hypot(f.x-x,f.y-y) };
});

export const riverChecks = Object.entries(courses).flatMap(([name,samples]) => {
  const river = rivers.find(r => r.name === name);
  const trace = name==='Dunărea' ? [...samples,...easternArm] : samples;
  return trace.map(p => ({ name, p, distance:Math.min(...river.paths.map(line=>error(p,line))) }));
});

// Independent location check: compare each association against the *two
// original sheets*, not the snapped atlas city/stream coordinates. Sheet 1
// covers the major channels but not every additional local tributary.
export const associationChecks = cityChecks.flatMap(({name,x,y}) => {
  const town = cities.find(c => c.name===name);
  return town.rivers.filter(r=>courses[r.name]).map(r => ({
    name:`${name}–${r.name}`, p:[Math.round(x),Math.round(y)],
    distance:Math.min(error([x,y],courses[r.name]), r.name==='Dunărea' ? error([x,y],easternArm) : Infinity)
  }));
});

// Resolve the two discordant cross-sheet matches within a single edition.
export const localBuzauChecks = settlements.filter(([name])=>['Buzău','Făurei'].includes(name))
  .map(([name,x,y]) => ({name,p:[x,y],distance:error([x,y],buzauOnCitySheet)}));

export const sieuChecks = sieuOnCitySheet.map(p=>({
  name:'Șieu', p,
  distance:error(registration(2).project(...p),rivers.find(r=>r.name==='Șieu').paths[0])
}));

export const flankChecks = Object.entries(flanks).flatMap(([name, pair]) => {
  const unit = areas.find(a=>a.name.startsWith(name));
  return pair.map((p,i)=>({
    name,p, expectedInside:i===0,
    inside:unit.polygons.some(poly=>contains(poly,...registration(4).project(...p)))
  }));
});

export const reliefChecks = Object.entries(terrain).flatMap(([name,samples]) => {
  const unit = areas.find(a => a.name.startsWith(name));
  return samples.map(p => {
    const [x,y] = registration(4).project(...p);
    const owner = areas.find(a => a.polygons.some(poly=>contains(poly,x,y)));
    return { name, p, x, y, actual:owner?.name, distance:owner===unit ? 0 :
      Math.min(...unit.polygons.map(poly=>error([x,y],[...poly,poly[0]]))) };
  });
});

export const edgeChecks = Object.entries(edges).flatMap(([name,samples]) => {
  const unit = areas.find(a => a.name.startsWith(name));
  return samples.map(p => ({
    name, p, distance: Math.min(...unit.polygons.map(poly=>error(registration(4).project(...p),[...poly,poly[0]])))
  }));
});
