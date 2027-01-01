// Runs in the optional audit browser, before drawing any overlay. Read connected
// paper regions directly from the supplied JPEG, never from the SVG paths.
export async function compareSheet({jpeg, terrain, areas, sx, sy, tx, ty}) {
  const img = new Image();
  img.src = 'data:image/jpeg;base64,' + jpeg;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const w = img.width, h = img.height;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  ctx.drawImage(img,0,0);
  const source = ctx.getImageData(0,0,w,h).data;
  const region = new Int32Array(w*h), counts = [0];
  for (let start=0; start<w*h; start++) {
    if (region[start] || source[4*start] < 224) continue;
    const stack = [start], id = counts.length;
    region[start] = id;
    counts.push(0);
    while (stack.length) {
      const p = stack.pop();
      counts[id]++;
      for (const k of [p-1,p+1,p-w,p+w]) {
        if (k < 0 || k >= w*h || region[k] || source[4*k] < 224) continue;
        if (Math.abs(k%w-p%w)>1) continue;
        region[k] = id;
        stack.push(k);
      }
    }
  }
  ctx.clearRect(0,0,w,h);
  ctx.setTransform(1/sx,0,0,1/sy,-tx/sx,-ty/sy);
  for (const [i,a] of areas.entries()) {
    ctx.fillStyle = `rgb(${i+1},0,0)`;
    for (const polygon of a.polygons) {
      ctx.beginPath();
      for (const [x,y] of polygon) ctx.lineTo(x,y);
      ctx.fill();
    }
  }
  const plotted = ctx.getImageData(0,0,w,h).data;
  return Object.entries(terrain).map(([name,probes]) => {
    const index = areas.findIndex(a=>a.name.startsWith(name))+1;
    // Ignore text and tiny white islands inside letters. Avoid choosing the
    // other side of a narrow strip by sampling only exact source points.
    const candidates = new Set(probes.map(([x,y])=>region[y*w+x])
      .filter(id=>counts[id]>200 && id!==region[0]));
    let pixels=0, matched=0;
    for (let p=0;p<w*h;p++) if (candidates.has(region[p])) {
      pixels++;
      if (plotted[4*p]===index) matched++;
    }
    return {name,components:[...candidates],pixels,matched};
  });
}
