import { border, contains } from './relief.js';
import { areas, rivers, subjectRivers, cities } from './atlas.js';

const width = 1160, height = 830;
const path = points => `M${points.join('L')}`;
const closed = polygon => `${path(polygon)}Z`;
const shape = area => area.polygons.map(closed).join('');
const stream = river => river.paths.map(path).join('');
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, low, high) => Math.max(low, Math.min(v, high));

// Relief edges stop at the floodplains, not the state boundary. Trace the
// outer riverbanks even when the hydrography layer is hidden.
function reach(line, from, to) {
  const index = p => line.findIndex(([x,y]) => p[0] === x && p[1] === y);
  return line.slice(index(from), index(to)+1);
}
const danube = rivers.find(r => r.name === 'Dunărea').paths[0];
const prut = rivers.find(r => r.name === 'Prut').paths[0];
const outline = closed([
  ...reach(border,[39,357],[702,65]), [709,45],[726,40],
  ...reach(prut,[736,41],[923,482]), ...reach(border,[930,480],[824,695]),
  ...reach(danube,[158,582],[824,695]).reverse(), ...reach(border,[151,570],[49,376])
]);

function lineDistance({ x, y }, points) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], dx = points[i][0] - ax, dy = points[i][1] - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}

function gap(point, feature) {
  if (feature.type === 'city') return distance(point, feature);
  if (feature.type === 'river') return Math.min(...feature.paths.map(line => lineDistance(point, line)));
  return feature.polygons.some(p => contains(p, point.x, point.y)) ? 0 : Infinity;
}

export function nearest(point, features, pixel, markers = []) {
  const hits = [];
  for (const f of features) {
    let d = gap(point, f) / pixel;
    const marker = markers.find(m => m.target === f);
    if (marker) {
      const numberGap = distance(marker, point) / pixel;
      // A badge can extend over the neighbouring polygon or a tributary.
      d = numberGap <= 12 ? numberGap - 13 : Math.min(d, numberGap);
    }
    if (d <= 22) hits.push({ f, d });
  }
  // In combined views a town sits directly on a river, inside a relief polygon.
  // Favour points at close range; a slightly wider tap reaches the water or land.
  const mixed = new Set(features.map(f => f.type)).size > 1;
  const rank = ({f, d}) => !mixed ? d : f.type === 'city' ? d - 5 : f.type === 'river' ? d : 7;
  return hits.sort((a,b) => rank(a) - rank(b)).map(hit => hit.f);
}

// Distinguish an intentional tap inside a small unit from an uncertain tap on
// its border. No question or correct answer participates in this decision.
export function ambiguousArea(point, hit, pixel) {
  const nearCentre = areas.find(f => distance(f,point) <= 6 * pixel);
  if (nearCentre) return nearCentre !== hit;
  return areas.some(f => f !== hit && f.polygons.some(p =>
    lineDistance(point, [...p,p[0]]) <= 2.5 * pixel));
}

export function positionNumbers(questions, pixel) {
  const placed = [];
  // Fixed areas take precedence; flexible arrow and dot labels route around them.
  for (const { target, marker: number } of questions.toReversed()) {
    const { x, y, type } = target;
    const length = type === 'area' ? 0 : type === 'river' ? 29 : 17;
    let best = -Infinity, choice;
    for (let i = 0; i < (length ? 24 : 1); i++) {
      const angle = Math.PI * (i - 6) / 12;
      const p = { x: x + Math.cos(angle) * length * pixel, y: y + Math.sin(angle) * length * pixel };
      const labelGap = Math.min(...placed.map(m => Math.max(Math.abs(m.x-p.x), Math.abs(m.y-p.y))));
      const room = Math.min(p.x + 18, 1142 - p.x, p.y + 10, 820 - p.y, labelGap - 10 * pixel,
        ...questions.filter(q => q.target !== target).map(q => distance(p, q.target)))
        - (labelGap < 21 * pixel ? 8 * pixel : 0);
      if (room > best) {
        best = room;
        choice = { ...p, angle, target, number };
      }
    }
    placed.push(choice);
  }
  return placed;
}

function numberSymbol(m, pixel, active) {
  const { number, angle, target: f } = m;
  const river = f.type === 'river';
  const area = f.type === 'area';
  const mark = river ? `<path d="M22 0H2 M9 -4L2 0L9 4" transform="rotate(${angle * 180 / Math.PI})"/>` :
    area ? '' : '<circle r="5"/>';
  return `<g class="number ${f.type}${active ? ' active' : ''}" data-number="${number}" transform="translate(${f.x} ${f.y}) scale(${pixel})">
    ${mark}<g transform="translate(${(m.x-f.x)/pixel} ${(m.y-f.y)/pixel})">
      ${area ? '<circle class="badge" r="11"/>' : '<rect class="badge" x="-10" y="-10" width="20" height="20" rx="4"/>'}
      <text y="5">${number}</text></g></g>`;
}

// Move the cross, not the map. Keep a leader at the actual wrong location
// when the two symbols would collide or a numbered badge covers the point.
function mistakePosition(f, markers, pixel, selected, bounds) {
  if (!f) return null;
  const {left,top,w,h} = bounds;
  const inside = ({x,y},pad) => x >= left+pad && x <= left+w-pad && y >= top+pad && y <= top+h-pad;
  if (!inside(f,0)) return f;
  const direction = markers.length ? 0 : Math.atan2(f.y-selected.y,f.x-selected.x);
  const clearance = !markers.length && f.type === 'city' ? 40 : 22;
  for (let radius = 0; radius <= 80; radius += 8) {
    for (let i=0; i<16; i++) {
      const angle = direction + i*Math.PI/8;
      const x = f.x + radius*pixel*Math.cos(angle);
      const y = f.y + radius*pixel*Math.sin(angle);
      if (!inside({x,y},14*pixel)) continue;
      // Leave space for the stroked cross, its halo and the 11px area badge.
      if (distance({x,y},selected) < clearance*pixel || markers.some(m =>
        Math.max(Math.abs(m.x-x),Math.abs(m.y-y)) < 26*pixel)) continue;
      return radius ? {x,y} : f;
    }
  }
  return f;
}

// After manual pan or an assisted zoom the answer may be off screen.
// Show its national context without changing the user's zoom or centre.
function overview(f, wrong, pixel, {left,top,w,h}) {
  if (f.x>=left+12*pixel && f.x<=left+w-12*pixel && f.y>=top+12*pixel && f.y<=top+h-12*pixel) return '';
  const size = Math.min(w*.36,150*pixel);
  const x = wrong && wrong.x<left+w/2 ? left+w-size : left;
  const target = f.type==='city' ? `<circle cx="${f.x}" cy="${f.y}" r="48" fill="var(--success)"/>` :
    f.type==='river' ? `<path d="${stream(f)}" fill="none" stroke="var(--water)" stroke-width="30"/>` :
    `<path d="${shape(f)}" fill="var(--success)"/>`;
  return `<g class="overview" transform="translate(${x} ${top}) scale(${size/width})">
    <rect width="${width}" height="${height}" fill="white"/>
    <path d="${outline}" fill="#edf1f2" stroke="#40505a" stroke-width="14"/>${target}</g>`;
}

function highlight(f, pixel) {
  if (!f) return '';
  if (f.type === 'area') return `<path class="selected-area" d="${shape(f)}"/>`;
  const tracks = f.type === 'river' ? [f] : f.rivers;
  const water = tracks.map(r => `<g class="selected-river" data-id="${r.id}">
    <path d="${stream(r)}"/><path d="${stream(r)}"/></g>`).join('');
  return water + (f.type === 'river' ? `<circle class="locator" cx="${f.x}" cy="${f.y}" r="${10 * pixel}"/>` : '');
}

// Fit captions in screen pixels, reserving the selected point, course, and
// any wrong answer. If space runs out the detail panel still has the full name.
function placeCaptions(svg, tags, incorrect, cross, left, top, pixel, zoom) {
  const project = ({x,y}) => ({x:(x-left)/pixel,y:(y-top)/pixel});
  const w = width/zoom/pixel, h = height/zoom/pixel;
  const reserved = [project(tags[0])];
  if (incorrect) reserved.push(project(incorrect));
  if (cross && cross !== incorrect) reserved.push(project(cross));
  const water = tags[0]?.rivers ?? tags;
  const lines = water.flatMap(r => r.paths.map(line => line.map(([x,y]) => project({x,y}))));
  const labels = [];
  const towns = tags.length > 1 && svg.querySelector('.town') ? cities.map(project) : [];
  svg.querySelectorAll('.caption').forEach((group,index) => {
    const text = group.querySelector('text'), f = tags[index], anchor = project(f);
    const limit = w * (zoom === 1 ? .51 : .74);
    if (text.getBBox().width > limit && f.name.includes(' ')) {
      const words = f.name.split(' ');
      const split = Math.ceil(words.length/2);
      text.innerHTML = `<tspan x="0">${words.slice(0,split).join(' ')} </tspan><tspan x="0" dy="1.1em">${words.slice(split).join(' ')}</tspan>`;
    }
    const box = text.getBBox();
    if (box.width > limit || box.height > h*.22 || anchor.x < 0 || anchor.x > w || anchor.y < 0 || anchor.y > h) {
      group.remove();
      return;
    }
    const bw = box.width+8, bh = box.height+2;
    const sides = f.type === 'river' ? [1,-1] : [-1,1];
    // A river caption can point to another bend. Keep the city pin fixed.
    const anchors = [anchor];
    if (index) {
      for (const [x,y] of f.paths[0]) {
        const bend = project({x,y});
        if (distance(bend,anchor)<75 && bend.x>0 && bend.x<w && bend.y>0 && bend.y<h &&
            anchors.every(p=>distance(p,bend)>18) && towns.every(p=>distance(p,bend)>5)) anchors.push(bend);
      }
    }
    let best, cost = Infinity;
    for (const point of anchors) {
      const positions = [];
      for (const gap of [17,30,45,64,84]) for (const side of sides) {
        for (const shift of [0,.4,-.4]) {
          positions.push([point.x-bw/2+bw*shift,side<0 ? point.y-gap-bh : point.y+gap]);
          positions.push([side<0 ? point.x-gap-bw : point.x+gap,point.y-bh/2+bh*shift]);
        }
      }
      for (const [px,py] of positions) {
        const x = clamp(px,5,w-bw-5), y = clamp(py,5,h-bh-5);
        const overlaps = (l,t,r,b) => x < r && x+bw > l && y < b && y+bh > t;
        if ((zoom===1 && x<.12*w && y<.26*h) ||
            reserved.some(p=>overlaps(p.x-14,p.y-14,p.x+14,p.y+14)) ||
            labels.some(p=>overlaps(p.x-4,p.y-4,p.right+4,p.bottom+4)) ||
            lines.some(line=>line.some((p,i)=>{
              const q = line[i-1] ?? p;
              return overlaps(Math.min(p.x,q.x)-5,Math.min(p.y,q.y)-5,Math.max(p.x,q.x)+5,Math.max(p.y,q.y)+5);
            }))) continue;
        const leader = Math.hypot(point.x-clamp(point.x,x,x+bw),point.y-clamp(point.y,y,y+bh));
        if (index && leader>cost) continue;
        const covered = index ? towns.filter(p=>overlaps(p.x-4,p.y-4,p.x+4,p.y+4)).length : 0;
        const score = leader + covered*12 + distance(point,anchor)*.1;
        if (score < cost) { best = {x,y,point}; cost = score; }
        if (!index || (covered===0 && leader<=17)) break;
      }
    }
    if (!best) { group.remove(); return; }
    const {x,y,point} = best;
    labels.push({x,y,right:x+bw,bottom:y+bh});
    group.setAttribute('transform',`translate(${left+x*pixel} ${top+y*pixel}) scale(${pixel})`);
    const ax = point.x-x, ay = point.y-y;
    const endX = clamp(ax,0,bw), endY = clamp(ay,0,bh);
    const offset = (index ? 2 : 11)/Math.hypot(ax-endX,ay-endY);
    group.querySelector('path').setAttribute('d',`M${endX} ${endY}L${ax+(endX-ax)*offset} ${ay+(endY-ay)*offset}`);
    const bg = group.querySelector('rect');
    bg.setAttribute('width',bw);
    bg.setAttribute('height',bh);
    text.setAttribute('transform',`translate(${4-box.x} ${1-box.y})`);
  });
}

export function createMap(svg, select) {
  let view, markers = [], zoom = 1, cx = 562, cy = 405, pixel;
  let keyboardIndex = -1;
  const pointers = new Map();
  const local = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());

  function draw() {
    if (!view || !svg.clientWidth) return;
    const w = width / zoom, h = height / zoom;
    cx = clamp(cx, w / 2 - 18, 1142 - w / 2);
    cy = clamp(cy, h / 2 - 10, 820 - h / 2);
    svg.setAttribute('viewBox', `${cx-w/2} ${cy-h/2} ${w} ${h}`);
    pixel = Math.max(w / svg.clientWidth, h / svg.clientHeight);
    const { layers, selected, exam = [], active, incorrect, label } = view;
    const visible = type => layers.includes(type);
    const water = view.explore ? rivers : subjectRivers;
    const dot = clamp(2.6 + svg.clientWidth / 500, 3, 5) * pixel;
    markers = positionNumbers(exam, pixel);
    const bounds = {left:cx-w/2,top:cy-h/2,w,h};
    const cross = mistakePosition(incorrect,markers,pixel,selected,bounds);
    const tags = [];
    if (label && selected && selected.type !== 'area') tags.push(selected);
    if (selected?.type === 'city' && view.explore && selected.rivers.length && distance(selected, selected.rivers[0]) / pixel > 55) {
      const r = selected.rivers[0];
      tags.push(r);
    }
    const focus = view.options[keyboardIndex];
    svg.innerHTML = `<defs>
      <pattern id="ink" width="${7*pixel}" height="${7*pixel}" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
        <rect width="100%" height="100%"/><path d="M0 0V${7*pixel}" stroke-width="${2.5*pixel}"/>
      </pattern>
      <pattern id="shade" width="${6*pixel}" height="${6*pixel}" patternUnits="userSpaceOnUse">
        <rect width="100%" height="100%" fill="#cad3da"/><circle cx="${3*pixel}" cy="${3*pixel}" r="${pixel}" fill="#56636f"/>
      </pattern>
    </defs>
    <path fill="#d7ebf7" d="M1090 501L1142 490V820H955L975 754L982 711L978 695L976 663L985 651L999 630L1020 598L1047 579L1068 579L1081 570L1093 528Z"/>
    <path class="land" d="${outline}"/>
    ${visible('area') ? areas.map(f => `<path class="region h${f.height}" data-id="${f.id}" d="${shape(f)}"/>`).join('') : ''}
    ${exam.filter(q => q.target.type === 'area').map(q => `<path class="shaded" d="${shape(q.target)}"/>`).join('')}
    ${selected?.type === 'area' ? highlight(selected, pixel) : ''}
    <path class="outline" d="${outline}"/>
    ${visible('river') ? water.map(r => `<path class="river-course" data-id="${r.id}" d="${stream(r)}"/>`).join('') : ''}
    ${selected?.type !== 'area' ? highlight(selected, pixel) : ''}
    ${visible('city') ? cities.map(f => `<circle class="town" data-id="${f.id}" cx="${f.x}" cy="${f.y}" r="${dot}"/>`).join('') : ''}
    ${cross && cross!==incorrect ? `<path class="leader" d="M${incorrect.x},${incorrect.y}L${cross.x},${cross.y}"/>` : ''}
    ${selected?.type === 'city' ? `<g class="selected-city" transform="translate(${selected.x} ${selected.y}) scale(${pixel})">
      <circle class="halo" r="13"/>
      <circle r="10"/><circle r="4"/></g>` : ''}
    ${cross ? `<g transform="translate(${cross.x} ${cross.y}) scale(${pixel})">
      <path class="cross-halo" d="M-6 -6L6 6M-6 6L6 -6"/><path class="cross" d="M-6 -6L6 6M-6 6L6 -6"/></g>` : ''}
    ${markers.map(m => numberSymbol(m, pixel, m.target === active)).join('')}
    ${selected && !view.explore && zoom>1 ? overview(selected,incorrect,pixel,bounds) : ''}
    ${tags.map((f,i) => `<g class="caption ${f.type}"><path/><rect class="callout" rx="4"/><text class="${i ? 'water-name' : 'place'} ${f.type}">${f.name}</text></g>`).join('')}
    ${focus ? `<circle class="key-focus" cx="${focus.x}" cy="${focus.y}" r="${13*pixel}"/>` : ''}`;
    if (tags.length) placeCaptions(svg,tags,incorrect,cross,bounds.left,bounds.top,pixel,zoom);
    svg.dataset.zoom = zoom.toFixed(2);
    document.querySelector('#out').disabled = zoom <= 1;
    document.querySelector('#in').disabled = zoom >= 12;
  }

  function scale(factor, anchor = {x:cx,y:cy}) {
    const next = clamp(zoom * factor, 1, 12);
    cx = anchor.x - (anchor.x - cx) * zoom / next;
    cy = anchor.y - (anchor.y - cy) * zoom / next;
    zoom = next;
    draw();
  }
  function reset() { zoom = 1; cx = 562; cy = 405; draw(); }
  function zoomButton(factor) {
    if (view.selected) { cx = view.selected.x; cy = view.selected.y; }
    scale(factor);
  }
  document.querySelector('#in').onclick = () => zoomButton(1.8);
  document.querySelector('#out').onclick = () => zoomButton(1 / 1.8);
  document.querySelector('#fit').onclick = reset;
  svg.onwheel = e => { e.preventDefault(); scale(e.deltaY < 0 ? 1.25 : .8, local(e)); };
  svg.onpointerdown = e => {
    svg.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x:e.clientX, y:e.clientY, startX:e.clientX, startY:e.clientY });
    if (pointers.size > 1) for (const p of pointers.values()) p.moved = true;
  };
  svg.onpointermove = e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const other = [...pointers.values()].find(item => item !== p);
    const current = {x:e.clientX, y:e.clientY};
    if (Math.hypot(p.startX-current.x, p.startY-current.y) > 7) p.moved = true;
    if (other) {
      // The stationary fingertip must keep pointing at the same map coordinate.
      const anchor = local({clientX:other.x, clientY:other.y});
      scale(distance(current, other) / Math.max(1, distance(p,other)), anchor);
    } else if (p.moved && zoom > 1) {
      cx -= (current.x-p.x)*pixel;
      cy -= (current.y-p.y)*pixel;
      draw();
    }
    Object.assign(p, current);
  };
  svg.onpointerup = e => {
    const p = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (p && !p.moved && view.options.length) {
      const point = local(e);
      const candidates = nearest(point, view.options, pixel, markers);
      const [first, second] = candidates;
      if (view.assist && view.options[0].type==='area' && zoom < 3 &&
          ambiguousArea(point,first,pixel)) {
        cx = point.x; cy = point.y;
        scale(4);
        document.querySelector('#hint').textContent = 'Atinge zona.';
        return;
      }
      // No answer is read here: a touch between two close symbols opens a
      // larger view of that cluster, irrespective of which one is correct.
      if (view.assist && second && zoom < 12 && first.type !== 'area') {
        const a = gap(point,first)/pixel, b = gap(point,second)/pixel;
        if (a > 1.2 && b <= 16 && b-a < 7) {
          cx = point.x; cy = point.y;
          scale(clamp(48 / (a+b), 2, 10));
          document.querySelector('#hint').textContent = first.type === 'city' ? 'Atinge punctul.' : 'Atinge râul.';
          return;
        }
      }
      select(candidates[0], candidates);
    }
  };
  svg.onpointercancel = e => pointers.delete(e.pointerId);
  svg.onkeydown = e => {
    if (!view.options.length) return;
    if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      const delta = ['ArrowUp','ArrowLeft'].includes(e.key) ? -1 : 1;
      keyboardIndex = (Math.max(keyboardIndex, delta < 0 ? 0 : -1) + delta + view.options.length) % view.options.length;
      const item = view.options[keyboardIndex];
      cx = item.x; cy = item.y;
      draw();
    } else if (['Enter',' '].includes(e.key) && keyboardIndex >= 0) {
      e.preventDefault();
      select(view.options[keyboardIndex], []);
    }
  };
  const resize = new ResizeObserver(draw);
  resize.observe(svg);
  // The viewport can stay the same size when the user enlarges text.
  resize.observe(document.querySelector('.brand'));
  return (next, keepZoom = false) => {
    view = next;
    keyboardIndex = -1;
    svg.setAttribute('tabindex', view.options.length ? '0' : '-1');
    if (keepZoom) draw();
    else reset();
  };
}
