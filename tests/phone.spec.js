import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test, expect } from '@playwright/test';
import { features, quizFeatures, cities, rivers, areas, subjectRivers } from '../public/atlas.js';
import { makeRound, parseRound, types } from '../public/quiz.js';
import { referenceRivers } from '../public/clues.js';

let server, base;
test.beforeAll(async () => {
  server = spawn(process.execPath, ['server.js'], { env:{ ...process.env, PORT:'0' } });
  const [line] = await once(server.stdout, 'data');
  base = line.toString().trim().split(' ').at(-1);
});
test.afterAll(() => server?.kill());
test.beforeEach(async ({page}) => {
  page.on('pageerror', error => { throw error; });
});

async function fits(page) {
  const overflow = await page.evaluate(() => [...document.querySelectorAll('button,h1,h2,p,main')]
    .filter(el => el.clientWidth > 0 && (el.scrollWidth > el.clientWidth+1 || el.getBoundingClientRect().right > innerWidth+1 ||
      (el.matches('button') && (el.getBoundingClientRect().height < 44 || el.getBoundingClientRect().width < 44))))
    .map(el => el.textContent));
  expect(overflow).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

async function enlarge(page) {
  await page.addStyleTag({content:':root { font-size:200% }'});
  await expect(page.locator('html')).toHaveCSS('font-size','32px');
}

// A cold first ResizeObserver notification can replace SVG descendants
// between the navigation load event and the first pointer interaction.
async function renderedBox(target) {
  await expect(target).toBeVisible();
  let box;
  await expect.poll(async () => {
    box = await target.boundingBox();
    return !!box && box.width>0 && box.height>0;
  }).toBe(true);
  return box;
}
async function tapAt(page, f) {
  const map = page.locator('#map[data-zoom]');
  await expect(map).toBeVisible();
  const pt = await map.evaluate((svg, {x,y}) => {
    const p = new DOMPoint(x,y).matrixTransform(svg.getScreenCTM());
    return [p.x, p.y];
  }, {x:f.x,y:f.y});
  await page.touchscreen.tap(...pt);
}

async function offsetTap(page,name,dx,dy) {
  const town = cities.find(c=>c.name===name);
  const target = page.locator(`.town[data-id="${town.id}"]`);
  const box = await renderedBox(target);
  await page.touchscreen.tap(box.x+box.width/2+dx,box.y+box.height/2+dy);
}

async function toggleLayers(page,...types) {
  await page.tap('#layers');
  for (const type of types) await page.tap(`[data-layer="${type}"]`);
  await page.tap('#close');
}

test('discovery stays on screen on narrow phones and for all 77 cities', async ({page}) => {
  for (const [width,height] of [[320,568],[360,640],[360,780],[375,667],[375,812],[384,832],[393,852],[430,932]]) {
    await page.setViewportSize({width,height});
    await page.goto(base);
    const tools = await renderedBox(page.locator('.tools'));
    expect(tools.height).toBeLessThan(70);
    await expect(page.locator('.nearby')).toBeInViewport({ratio:1});
    await page.locator('.nearby button').filter({hasText:'Deva'}).tap();
    await expect(page.locator('.nearby')).toBeInViewport({ratio:1});
    await fits(page);
    // Check every city through Index without scrolling shortcuts into view.
    const clipped = await page.evaluate(ids=>{
      const find = sel=>document.querySelector(sel);
      return ids.filter(id=>{
        find('#index').click();
        find(`#content [data-select="${id}"]`).click();
        const nearby = find('.nearby');
        return scrollY || !nearby || nearby.getBoundingClientRect().bottom>innerHeight ||
          nearby.scrollWidth>nearby.clientWidth || [...document.querySelectorAll('#panel button:not(.recenter)')].some(btn=>{
            const b=btn.getBoundingClientRect();
            return b.width<44 || b.height<44 || b.right>innerWidth || b.bottom>innerHeight;
          });
      });
    },cities.map(c=>c.id));
    expect(clipped,`${width} × ${height}`).toEqual([]);
  }
});

test('map-first portrait, nearby discovery and three views from west to east', async ({page}) => {
  await page.setViewportSize({width:393,height:852});
  await page.goto(base);
  const map = page.locator('#map');
  const zoom = () => map.getAttribute('data-zoom');
  const regional = await zoom();
  const coversPhone = async () => {
    const frame = await renderedBox(map), shape = await renderedBox(page.locator('.outline'));
    expect(frame.y).toBeGreaterThanOrEqual(0);
    expect(frame.y+frame.height).toBeLessThanOrEqual(852);
    expect(Math.min(frame.y+frame.height,shape.y+shape.height)-Math.max(frame.y,shape.y)).toBeGreaterThanOrEqual(852*.6);
    const landRows = await map.evaluate(svg=>{
      const rect=svg.getBoundingClientRect();
      const land=svg.querySelector('.land'), toAtlas=svg.getScreenCTM().inverse();
      let rows=0;
      for (let y=rect.top;y<rect.bottom;y++) {
        for (let x=rect.left+2;x<rect.right;x+=4) {
          if (land.isPointInFill(new DOMPoint(x,y).matrixTransform(toAtlas)) && svg.contains(document.elementFromPoint(x,y))) {
            rows++;
            break;
          }
        }
      }
      return rows;
    });
    expect(landRows).toBeGreaterThanOrEqual(852*.6);
    await expect(page.locator('.river-course')).toHaveCount(57);
    await fits(page);
  };
  await coversPhone();
  await expect(page.locator('#panel')).toContainText('Atinge');
  await page.locator('.bearing').filter({hasText:'Deva'}).tap();
  await expect(page.locator('.water')).toHaveText('Mureș');
  await coversPhone();
  await page.locator('.nearby button').filter({hasText:'Hunedoara'}).tap();
  await expect(page.locator('.water')).toContainText('Cerna');
  await page.tap('#in');
  const local = await zoom();
  expect(Number(local)).toBeGreaterThan(Number(regional));
  await expect(page.locator('#in')).toBeDisabled();
  const deva=await renderedBox(page.locator('.town[data-id="26"]'));
  const hunedoara=await renderedBox(page.locator('.town[data-id="27"]'));
  expect(hunedoara.y-deva.y).toBeGreaterThan(44);
  for (const name of ['Deva','Hunedoara']) {
    await offsetTap(page,name,1,1);
    await expect(page.locator('#panel h2')).toHaveText(name);
  }
  await page.tap('#out');
  expect(await zoom()).toBe(regional);
  await page.tap('#fit');
  await insideMap(page,'.outline');
  await expect(page.locator('#out')).toBeDisabled();
  await page.tap('#in');
  expect(await zoom()).toBe(regional);
  for (const id of [23,58]) {
    const from = id===23 ? 25 : 368;
    for (let i=0; i<2; i++) {
      await page.mouse.move(from,295); await page.mouse.down();
      await page.mouse.move(393-from,295,{steps:6}); await page.mouse.up();
    }
    await insideMap(page,`.town[data-id="${id}"]`);
    if (id===58) {
      await expect(page.locator('.nearby')).toBeHidden();
      await expect(page.locator('.recenter')).toContainText('Sânnicolau Mare');
    }
    await tapAt(page,cities[id]);
    await expect(page.locator('#panel h2')).toHaveText(cities[id].name);
    await expect(page.locator('#overview')).toBeVisible();
  }
  await toggleLayers(page,'river');
  await expect(page.locator('#panel')).toContainText('Râurile sunt repere');
  await coversPhone();
  await page.mouse.move(20,295); await page.mouse.down();
  await page.mouse.move(375,295,{steps:6}); await page.mouse.up();
  await page.tap('.recenter');
  await insideMap(page,'.selected-city');
  await expect(page.locator('.nearby')).toBeVisible();
});

for (const [width,height] of [[320,568],[375,667],[430,932]]) {
  test(`full-width reset, paired names and scalable controls at ${width}`, async ({page}) => {
    await page.setViewportSize({width,height});
    await page.goto(base);
    await page.tap('#fit');
    const outline = await renderedBox(page.locator('.outline'));
    expect(outline.width).toBeGreaterThanOrEqual(width*.9);
    expect(outline.x).toBeGreaterThanOrEqual(0);
    expect(outline.x+outline.width).toBeLessThanOrEqual(width);
    await tapAt(page,cities.find(c=>c.name==='Arad'));
    for (const selector of ['#panel h2','.water','.place','.water-name']) {
      const label = page.locator(selector);
      await expect(label).toBeInViewport({ratio:1});
      expect(await label.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(18);
    }
    await page.tap('#layers');
    const relief = page.locator('[data-layer="area"]');
    await relief.focus();
    await page.keyboard.press('Space');
    await expect(relief).toBeFocused();
    await expect(relief).toHaveAttribute('aria-pressed','false');
    await expect(page.locator('.selected-river')).toHaveCount(1);
    await page.keyboard.press('Space');
    await expect(page.locator('.water-name')).toHaveText('Mureș');
    await page.tap('#close');
    await enlarge(page);
    await fits(page);
    await page.tap('#index');
    await page.tap('[data-list="river"]');
    await page.getByRole('button',{name:'Brațul Sfântu Gheorghe',exact:true}).tap();
    await expect(page.locator('#panel h2')).toHaveText('Brațul Sfântu Gheorghe');
    await fits(page);
  });

  test(`crowded map answers, feedback and labels stay usable at ${width}`, async ({page}) => {
    await page.setViewportSize({width,height});
    const enter = seed => page.goto(`${base}/?seed=${seed}&n=5&topic=city&mode=map`);
    for (const [seed,name] of [[33,'Brăila'],[0,'Mediaș']]) {
      await enter(seed);
      await expect(page.locator('#intro h1')).toContainText(name);
      if (width===430 && name==='Brăila') await page.tap('#east');
      await offsetTap(page,name,-3,-1);
      if (await page.locator('#hint').textContent()) {
        await expect(page.locator('progress')).toHaveAttribute('value','0');
        await offsetTap(page,name,-8,5);
      }
      await expect(page.locator('.yes')).toContainText(name);
    }
    await enter(0);
    const pair = cities.filter(c=>['Mediaș','Dumbrăveni'].includes(c.name));
    await tapAt(page,{x:(pair[0].x+pair[1].x)/2,y:(pair[0].y+pair[1].y)/2});
    await expect(page.locator('#hint')).toContainText('punctul');
    await expect(page.locator('progress')).toHaveAttribute('value','0');
    await expect(page.locator('.place')).toHaveCount(0);
    await offsetTap(page,'Dumbrăveni',7,5);
    await expect(page.locator('.no')).toContainText('Dumbrăveni');
    await expect(page.locator('.no h2')).toContainText('Mediaș');
    const dot = await renderedBox(page.locator('.selected-city')), cross = await renderedBox(page.locator('.cross'));
    expect(Math.hypot(dot.x-cross.x,dot.y-cross.y)).toBeGreaterThan(30);
    const caption = await renderedBox(page.locator('.place'));
    expect(caption.x+caption.width<cross.x || caption.y+caption.height<cross.y ||
      caption.x>cross.x+cross.width || caption.y>cross.y+cross.height).toBe(true);
    const next = await renderedBox(page.locator('#next'));
    expect(next.y+next.height).toBeLessThanOrEqual(height);
    await page.goto(`${base}/?seed=59&n=5&topic=area&mode=name`);
    const q = makeRound(features,parseRound(new URL(page.url()).search)).questions[0];
    const longWrong = q.choices.find(f=>f!==q.target && f.name.length>55);
    await page.tap(`[data-choice="${longWrong.id}"]`);
    await expect(page.locator('.feedback.no')).toContainText(longWrong.name);
    await expect(page.locator('.feedback.no')).toContainText(q.target.name);
    await expect(page.locator('#next')).toBeInViewport({ratio:1});
    await fits(page);
    await page.goto(base);
    await page.tap('#fit');
    await page.tap('#in');
    await tapAt(page,cities.find(c=>c.name==='Dej'));
    async function label(name) {
      await expect(page.locator('#panel h2')).toHaveText(name);
      await expect(page.locator('.place')).toHaveText(name);
      const box = await renderedBox(page.locator('.place')), frame = await renderedBox(page.locator('#map'));
      expect(box.x).toBeGreaterThanOrEqual(frame.x);
      expect(box.y).toBeGreaterThanOrEqual(frame.y);
      expect(box.x+box.width).toBeLessThanOrEqual(frame.x+frame.width);
      expect(box.y+box.height).toBeLessThanOrEqual(frame.y+frame.height);
    }
    await label('Dej');
    await page.tap('#fit');
    await tapAt(page,cities.find(c=>c.name==='Craiova'));
    await label('Craiova');
    await page.tap('#index');
    await page.tap('[data-list="river"]');
    await page.getByRole('button',{name:'Brațul Sfântu Gheorghe',exact:true}).tap();
    await label('Brațul Sfântu Gheorghe');
    await page.tap('#fit');
    for (const id of ['#in','#in','#out']) {
      await page.tap(id);
      await label('Brațul Sfântu Gheorghe');
      await expect(page.locator('.locator')).toBeInViewport({ratio:1});
    }
    await fits(page);
  });

  test(`border and local-waterway taps at ${width}`, async ({page}) => {
    await page.setViewportSize({width,height});
    for (const [seed,name] of [[12,'Podișul Mehedinți'],[33,'Dealurile Crișanei'],[21,'Subcarpații Getici']]) {
      await page.goto(`${base}/?seed=${seed}&topic=area&mode=map`);
      if (width===430) await page.tap('#west');
      const target=areas.find(a=>a.name===name);
      await expect(page.locator('#intro h1')).toContainText(name);
      const frame = await renderedBox(page.locator('#map[data-zoom]'));
      await tapAt(page,{x:target.x-5*1160/frame.width,y:target.y});
      if (await page.locator('#hint').textContent()) {
        await expect(page.locator('progress')).toHaveAttribute('value','0');
        await expect(page.locator('.selected-area')).toHaveCount(0);
        await tapAt(page,target);
      }
      await expect(page.locator('.feedback.yes')).toContainText(name);
    }
    for (const [seed,x,y,name] of [[64,578,564,'Podișul Getic'],[66,215,590,'Munții Banatului']]) {
      await page.goto(`${base}/?seed=${seed}&n=5&topic=area&mode=map`);
      if (width===430 && seed===66) await page.tap('#west');
      await tapAt(page,{x,y});
      await expect(page.locator('.feedback.yes')).toContainText(name);
    }
    await page.goto(`${base}/?seed=6&topic=river&mode=map`);
    await expect(page.locator('.river-course')).toHaveCount(subjectRivers.length);
    await tapAt(page,{x:666,y:563});
    await expect(page.locator('.feedback.yes')).toContainText('Prahova');
    await page.goto(base);
    for (const [type,name] of [['area','Câmpia Moldovei (Câmpia Jijiei)'],['city','Drobeta-Turnu Severin']]) {
      await page.tap('#index');
      await page.tap(`[data-list="${type}"]`);
      await page.getByRole('button',{name,exact:true}).tap();
      await expect(page.locator('#panel h2')).toHaveText(name);
      await page.tap('#fit');
      if (await page.locator('.place').count()) {
        const text = await renderedBox(page.locator('.place'));
        const compass = await renderedBox(page.locator('.north'));
        expect(text.x>compass.x+compass.width || text.y>compass.y+compass.height).toBe(true);
        expect(text.width).toBeLessThan(width*.52);
      }
    }
  });
}

test('answering never moves the map or puts the next action under a repeated tap', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const query of ['?seed=59&n=5&topic=area&mode=name','?seed=32&n=20&mode=both']) {
    const q = makeRound(features,parseRound(query)).questions[0];
    for (const choice of [q.target,q.choices.findLast(f=>f!==q.target)]) {
      await page.goto(base+'/'+query);
      const map = page.locator('#map[data-zoom]');
      const before = await renderedBox(map);
      const answer = page.locator(`[data-choice="${choice.id}"]`);
      await expect(answer).toBeInViewport({ratio:1});
      const box = await renderedBox(answer);
      const tap = () => page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
      await tap();
      await expect(page.locator('#next')).toBeInViewport({ratio:1});
      await expect(page.locator('.feedback h2')).toBeInViewport({ratio:1});
      expect(await map.boundingBox()).toEqual(before);
      await tap();
      await expect(page.locator('.feedback h2')).toContainText(q.target.name);
      await expect(page.locator('progress')).toHaveAttribute('value','1');
    }
  }
});

test('nearby wrong cities retain the national view, with the cross clear of the correction', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  for (const mode of ['name','map']) {
    await page.goto(`${base}/?seed=0&n=5&topic=city&mode=${mode}`);
    const map = page.locator('#map[data-zoom]');
    const before = await map.getAttribute('viewBox');
    if (mode==='name') await page.getByRole('button',{name:'Odorheiu Secuiesc'}).tap();
    else await tapAt(page,cities.find(c=>c.name==='Dumbrăveni'));
    await expect(page.locator('.feedback.no h2')).toHaveText('Mediaș');
    await expect(map).toHaveAttribute('viewBox',before);
    await expect(map).toHaveCSS('outline-style','none');
    const cross = await renderedBox(page.locator('.cross'));
    for (const selector of ['.place','.selected-city']) {
      const b = await renderedBox(page.locator(selector));
      expect(cross.x>b.x+b.width || cross.x+cross.width<b.x ||
        cross.y>b.y+b.height || cross.y+cross.height<b.y).toBe(true);
    }
  }
});

test('feedback reveals distant mistakes in place and retains touch scroll after enlarged choices', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  await page.goto(`${base}/?seed=33&n=5&topic=city&mode=map`);
  const map = page.locator('#map[data-zoom]');
  await page.tap('#in');
  const zoomed = await map.getAttribute('viewBox');
  await tapAt(page,cities.find(c=>c.name==='Mediaș'));
  await expect(page.locator('.feedback h2')).toHaveText('Brăila');
  await expect(map).not.toHaveAttribute('viewBox',zoomed);
  await expect(page.locator('.selected-city')).toBeInViewport({ratio:1});
  await expect(page.locator('.cross')).toBeInViewport({ratio:1});
  await page.tap('#fit');
  await expect(page.locator('.selected-city')).toBeInViewport({ratio:1});

  await page.goto(`${base}/?seed=59&n=5&topic=area&mode=name`);
  await enlarge(page);
  const last = page.locator('[data-choice]').last();
  await last.scrollIntoViewIfNeeded();
  const scrolled = await map.boundingBox();
  await last.tap();
  await expect(page.locator('.feedback.no')).toBeVisible();
  expect(await map.boundingBox()).toEqual(scrolled);
  await fits(page);
  await page.tap('#next');
  await expect(page.locator('#intro b .sr-only')).toHaveText('Întrebarea 2 din 5');
});

test('long relief prompts reserve space for an explicit outcome and the whole correction', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  const map = page.locator('#map[data-zoom]');
  for (const seed of [2,30,59]) {
    const query = `?seed=${seed}&n=5&topic=area&mode=map`;
    const {target} = makeRound(features,parseRound(query)).questions[0];
    const other = areas.filter(a=>a!==target).sort((a,b)=>b.name.length-a.name.length)[0];
    for (const chosen of [target,other]) {
      await page.goto(base+'/'+query);
      const before = await renderedBox(map);
      const view = await map.getAttribute('viewBox');
      await tapAt(page,chosen);
      const status = page.locator('.feedback strong');
      await expect(status).toHaveText(chosen===target ? /^\s*Corect/ : /^Greșit/);
      await expect(page.locator('.feedback h2')).toHaveText(target.name);
      for (const selector of ['.feedback strong','.feedback h2','.selected-area','#next']) {
        await expect(page.locator(selector)).toBeInViewport({ratio:1});
      }
      expect(await map.boundingBox()).toEqual(before);
      await expect(map).toHaveAttribute('viewBox',view);
    }
  }
});

test('the last wrapped option on an exam fits on the smallest phone', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  for (const [seed,mode,end] of [[8,'name',13],[5,'both',18]]) {
    const query = `?seed=${seed}&n=20&mode=${mode}`;
    await page.goto(base+'/'+query);
    for (const q of makeRound(features,parseRound(query)).questions.slice(0,end)) {
      const answer = q.mode==='map' ? page.locator(`[data-number="${q.marker}"] text`) : page.locator('[data-choice]').last();
      if (q.mode==='name') await expect(answer).toBeInViewport({ratio:1});
      await answer.tap();
      await page.tap('#next');
    }
  }
});

test('exam names identify their category and final answers fit without scrolling', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  const query = '?seed=32&n=20&mode=both';
  await page.goto(base+'/'+query);
  const map = page.locator('#map[data-zoom]');
  for (const q of makeRound(features,parseRound(query)).questions) {
    if (q.number===6 || q.number===10) {
      await expect(page.locator('#intro h1')).toContainText(q.number===6 ? 'orașul Bistrița' : 'râul Bistrița');
    }
    const target = q.mode==='map' ? page.locator(`[data-number="${q.marker}"] text`) : page.locator('[data-choice]').last();
    await expect(target).toBeInViewport({ratio:1});
    const box = await renderedBox(map);
    const view = await map.getAttribute('viewBox');
    await target.tap();
    await expect(page.locator('#next')).toBeInViewport({ratio:1});
    await expect(page.locator('.feedback h2')).toBeInViewport({ratio:1});
    expect(await map.boundingBox()).toEqual(box);
    await expect(map).toHaveAttribute('viewBox',view);
    await page.tap('#next');
  }
});

test('exam review never obscures Brăila badge 5 with the wrong Făurei mark', async ({page}) => {
  await page.goto(`${base}/?seed=8&n=20&topic=all&mode=both`);
  const {questions}=makeRound(features,parseRound(new URL(page.url()).search));
  for (const q of questions) {
    if (q.mode==='map') await page.tap(`[data-number="${q.marker}"] text`);
    else await page.getByRole('button',{name:q.number===4?'Făurei':q.target.name,exact:true}).tap();
    await page.tap('#next');
  }
  await expect(page.locator('#panel h2')).toContainText('5. Brăila');
  const cross=await renderedBox(page.locator('.cross'));
  const badges=await page.locator('.number .badge').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().toJSON()));
  for (const b of badges) expect(cross.x>b.right || cross.x+cross.width<b.left ||
    cross.y>b.bottom || cross.y+cross.height<b.top).toBe(true);
});

for (const [width, height] of [[320,640],[360,780],[375,812],[393,852],[430,932],[844,390],[1280,800],[1920,1080]]) {
  test(`home, layers, zoom and quiz navigation ${width}×${height}`, async ({browser}) => {
    const page = await browser.newPage({viewport:{width,height},hasTouch:true,deviceScaleFactor:width===393?3:1});
    try {
      await page.goto(base);
      await fits(page);
      await expect(page.locator('#explore')).toBeVisible();
      await expect(page.locator('.town')).toHaveCount(cities.length);
      await expect(page.locator('.river-course')).toHaveCount(rivers.length);
      await expect(page.locator('.region')).toHaveCount(areas.length);
      await page.tap('#fit');
      for (const name of ['Arad','București','Iași','Timișoara']) {
        const city = cities.find(f => f.name === name);
        await tapAt(page, city);
        await expect(page.locator('h2').first()).toHaveText(name);
        await expect(page.locator('.water')).toContainText(city.rivers[0].name);
        await expect(page.locator('.selected-river').first()).toHaveAttribute('data-id', String(city.rivers[0].id));
      }
      await toggleLayers(page,'city','area');
      await expect(page.locator('.town')).toHaveCount(0);
      await page.tap('#in');
      expect(Number(await page.locator('#map').getAttribute('data-zoom'))).toBeGreaterThan(1);
      for (const name of ['Târnava Mare','Târnava Mică']) {
        await tapAt(page,rivers.find(f => f.name === name));
        await expect(page.locator('#panel h2')).toHaveText(name);
      }
      await page.tap('#fit');
      await toggleLayers(page,'river','area');
      await tapAt(page,areas.find(f => f.name === 'Podișul Getic'));
      await expect(page.locator('#panel h2')).toHaveText('Podișul Getic');
      await expect(page.locator('.selected-area')).toHaveCount(1);
      await page.tap('#menu');
      await expect(page.locator('#sound')).toBeVisible();
      await page.tap('#close');
      await page.tap('#quiz');
      await fits(page);
      await page.tap('[data-count="20"]');
      await page.tap('#start');
      await fits(page);
      await expect(page.locator('.number.city')).toHaveCount(6);
      await expect(page.locator('.number.river path')).toHaveCount(6);
      await expect(page.locator('.number.area')).toHaveCount(8);
      await expect(page.locator('.shaded')).toHaveCount(8);
      expect((await page.locator('.number text').allTextContents()).map(Number).sort((a,b)=>a-b))
        .toEqual(Array.from({length:20},(_,i) => i+1));
    } finally { await page.close(); }
  });
}

test('tap every map feature in an isolated layer on a phone', async ({page}) => {
  await page.goto(base);
  await page.tap('#fit');
  for (const type of types) {
    await page.tap('#layers');
    for (const t of types) {
      const toggle = page.locator(`[data-layer="${t}"]`);
      if ((await toggle.getAttribute('aria-pressed') === 'true') !== (t === type)) await toggle.tap();
    }
    await page.tap('#close');
    for (const f of features.filter(f => f.type === type)) {
      await tapAt(page,f);
      await expect(page.locator('#panel h2')).toHaveText(f.name, { timeout:1200 });
      if (f.type === 'area') {
        const path = await page.locator('.selected-area').getAttribute('d');
        expect(path).toBe(await page.locator(`.region[data-id="${f.id}"]`).getAttribute('d'));
      }
      if (f.type === 'river') {
        const path = await page.locator('.selected-river path').first().getAttribute('d');
        expect(path).toBe(await page.locator(`.river-course[data-id="${f.id}"]`).getAttribute('d'));
      }
      if (f.type === 'city') {
        for (const river of f.rivers) await expect(page.locator('.water')).toContainText(river.name);
      }
    }
  }
});

test('a pinch separates close city dots; off-centre taps, reset, index, keyboard and rotation', async ({page}) => {
  await page.setViewportSize({width:320,height:640});
  await page.goto(base);
  await page.tap('#fit');
  await toggleLayers(page,'river','area');
  const cdp = await page.context().newCDPSession(page);
  const box = await renderedBox(page.locator('#map[data-zoom]'));
  const x = box.x+(511+18)*box.width/1160, y = box.y+box.height/2+(376-405)*box.width/1160;
  const pinch = (type,d) => cdp.send('Input.dispatchTouchEvent', {
    type,touchPoints:d ? [{id:1,x:x-d,y},{id:2,x:x+d,y}] : []
  });
  await pinch('touchStart',10);
  await pinch('touchMove',55);
  await pinch('touchEnd',0);
  expect(Number(await page.locator('#map').getAttribute('data-zoom'))).toBeGreaterThan(4);
  for (const [name,offset] of [['Mediaș',-6],['Dumbrăveni',6]]) {
    const c = cities.find(f=>f.name===name);
    await tapAt(page,{x:c.x+offset,y:c.y+6});
    await expect(page.locator('#panel h2')).toHaveText(name);
  }
  const view = await page.locator('#map').getAttribute('viewBox');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-40,y:y-20}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect(page.locator('#map')).not.toHaveAttribute('viewBox',view);
  await expect(page.locator('#panel h2')).toHaveText('Dumbrăveni');
  await page.tap('#fit');
  await page.tap('#index');
  await page.tap('[data-list="river"]');
  await page.getByRole('button',{name:'Brațul Chilia',exact:true}).tap();
  await expect(page.locator('#panel h2')).toHaveText('Brațul Chilia');
  await page.setViewportSize({width:844,height:390});
  await fits(page);
  await page.focus('#map');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator('#panel h2')).toHaveText('Satu Mare');
});

test('start both short lengths from home and retry without keeping score', async ({page}) => {
  await page.goto(base);
  await page.tap('#quiz');
  await page.tap('[data-mode="name"]');
  for (const count of [5,10]) {
    await page.tap(`[data-count="${count}"]`);
    // The centre can coincide with the first option. This is an intentional
    // answer, not the repeated activation exercised by the double-tap test.
    await page.tap('#start',{position:{x:30,y:24}});
    await expect(page.locator('#intro b .sr-only')).toHaveText(`Întrebarea 1 din ${count}`);
    const link = page.url();
    await playThrough(page, () => false);
    await page.tap('#retry');
    expect(page.url()).toBe(link);
    await expect(page.locator('#intro')).toContainText('Scor: 0');
    await page.tap('#quiz');
    await page.tap('#leave');
  }
});

test('two taps start mixed practice; both finishes lead directly to fresh practice', async ({page}) => {
  await page.setViewportSize({width:393,height:852});
  await page.goto(base);
  await page.evaluate(()=>{
    let seed=4;
    crypto.getRandomValues = values => { values[0]=seed++; return values; };
  });
  await page.tap('#quiz');
  await expect(page.locator('[data-mode="both"]')).toContainText('Ambele');
  await page.tap('#start');
  for (const seed of [4,5]) {
    expect(parseRound(new URL(page.url()).search)).toEqual({seed,topic:'all',mode:'both',count:5});
    await playThrough(page,()=>seed===4);
    await expect(page.locator('.clue')).toBeVisible();
    await expect(page.locator('.breakdown span')).toHaveCount(3);
    await expect(page.locator('.breakdown')).toContainText(seed===4 ? 'Orașe 0/2' : 'Orașe 2/2');
    await page.tap('#new');
    await expect(page.locator('progress')).toHaveAttribute('value','0');
  }
  expect(parseRound(new URL(page.url()).search).seed).toBe(6);
});

test('portrait searches reveal geographic comparisons only after answering, without moving the frame', async ({page}) => {
  await page.setViewportSize({width:393,height:852});
  for (const [topic,seed,reference] of [['city',70,'Constanța'],['area',6,'Brașov'],['river',4,'Sighișoara']]) {
    const query = `?seed=${seed}&topic=${topic}&mode=map`;
    const {target} = makeRound(features,parseRound(query)).questions[0];
    await page.goto(base+'/'+query);
    const map = page.locator('#map');
    const frame = await renderedBox(map);
    expect(frame.height).toBeGreaterThan(490);
    expect((await renderedBox(page.locator('.outline'))).height).toBeGreaterThan(450);
    await insideMap(page,'.outline',true);
    await expect(page.locator('.reference-name,.reference-mark,.clue')).toHaveCount(0);
    if (topic==='city') await page.tap('#east');
    const camera = await map.getAttribute('viewBox');
    await tapAt(page,target);
    await expect(page.locator('.reference-name')).toHaveText(reference);
    await expect(page.locator('.clue')).toContainText(reference);
    await expect(page.locator('.clue')).toBeInViewport({ratio:1});
    await expect(page.locator('#next')).toBeInViewport({ratio:1});
    await expect(map).toHaveAttribute('viewBox',camera);
    expect(await map.boundingBox()).toEqual(frame);
    await expect(page.locator('.river-course')).toHaveCount(57);
  }
});

for (const mode of ['map','name']) {
  test(`all 34 relief corrections and recaps keep labels outside the target, ${mode}`, async ({page}) => {
    await page.setViewportSize({width:393,height:852});
    const seen=new Set();
    const verify = async target=>{
      const {covered,courses} = await page.locator('#map').evaluate(svg=>{
        const area=svg.querySelector('.selected-area').getBoundingClientRect();
        const covered=[...svg.querySelectorAll('.caption rect,.caption text')].filter(el=>{
          const b=el.getBoundingClientRect();
          return b.left<area.right+2 && b.right>area.left-2 && b.top<area.bottom+2 && b.bottom>area.top-2;
        }).map(el=>el.parentNode.textContent);
        return {covered,courses:[...svg.querySelectorAll('.comparison-course')].map(el=>Number(el.dataset.id))};
      });
      expect(covered,target.name).toEqual([]);
      expect(courses.sort(),target.name).toEqual(referenceRivers(target).map(r=>r.id).sort());
      await expect(page.locator('.feedback h2')).toHaveText(target.name);
      seen.add(target.id);
    };
    for (const seed of [0,1,2,3,35,37]) {
      const query=`?seed=${seed}&n=10&topic=area&mode=${mode}`;
      const {questions}=makeRound(features,parseRound(query));
      await page.goto(base+'/'+query);
      for (const {target,choices} of questions) {
        await expect(page.locator('.caption,.comparison-course')).toHaveCount(0);
        if (mode==='name') await page.tap(`[data-choice="${choices.find(c=>c!==target).id}"]`);
        else {
          const picked=areas.find(f=>f!==target && ['Câmpia Transilvaniei','Podișul Târnavelor'].includes(f.name));
          await tapAt(page,picked);
        }
        await verify(target);
        await page.tap('#next');
      }
      for (const {target} of questions) {
        await verify(target);
        await page.tap('#forward');
      }
    }
    expect(seen.size).toBe(34);
  });
}

test('river naming has a distinct double stroke, search has none, and Timiș points to Lugoj', async ({page}) => {
  await page.setViewportSize({width:393,height:852});
  for (const seed of [9,1,22,19]) {
    const query=`?seed=${seed}&topic=river&mode=name`;
    await page.goto(base+'/'+query);
    const track=page.locator('.selected-river .track');
    await expect(track).toBeVisible();
    await expect(track).not.toHaveCSS('stroke-dasharray','none');
    const stroke = await page.locator('.selected-river path').nth(1).evaluate(el=>getComputedStyle(el).stroke);
    await expect(page.locator('.river-course').first()).not.toHaveCSS('stroke',stroke);
    await expect(page.locator('.caption,.clue')).toHaveCount(0);
    const {target}=makeRound(features,parseRound(query)).questions[0];
    await page.tap(`[data-choice="${target.id}"]`);
    await expect(track).toHaveCount(0);
    if (target.name==='Timiș') await expect(page.locator('.reference-name')).toHaveText('Lugoj');
    const unsafe = await page.locator('#map').evaluate(svg=>{
      const stroke=svg.querySelector('.selected-river path:nth-child(2)');
      const labels=[...svg.querySelectorAll('.caption rect')].map(el=>el.getBoundingClientRect());
      for (let i=0;i<stroke.getTotalLength();i++) {
        const pt=stroke.getPointAtLength(i).matrixTransform(stroke.getScreenCTM());
        if (labels.some(b=>pt.x>=b.left-3 && pt.x<=b.right+3 && pt.y>=b.top-3 && pt.y<=b.bottom+3)) return true;
      }
      return false;
    });
    expect(unsafe).toBe(false);
  }
  await page.goto(`${base}/?seed=7&topic=river&mode=map`);
  await expect(page.locator('.selected-river,.caption,.track,.locator')).toHaveCount(0);
  await page.tap('#fit');
  await page.touchscreen.tap(16,150);
  await expect(page.locator('#hint')).not.toBeEmpty();
  await page.tap('#in');
  await expect(page.locator('#hint')).toBeEmpty();
  await expect(page.locator('progress')).toHaveAttribute('value','0');
});

test('landscape toolbar stays under the map even with tall choices', async ({page}) => {
  for (const [width,height] of [[568,320],[667,375],[780,360],[844,390],[852,393],[932,430]]) {
    await page.setViewportSize({width,height});
    for (const url of [base,`${base}/?seed=9&topic=river&mode=name`]) {
      await page.goto(url);
      const map=await renderedBox(page.locator('#map'));
      const toolbar=await renderedBox(page.locator('.zoom'));
      expect(toolbar.y).toBeGreaterThanOrEqual(map.y+map.height-1);
      expect(toolbar.y+toolbar.height).toBeLessThanOrEqual(height);
      await fits(page);
    }
  }
});

test('unlabelled river forks zoom without guessing; distinct reaches accept near taps', async ({page}) => {
  await page.setViewportSize({width:393,height:852});
  for (const [seed,x,y] of [[10,445,210],[27,1010,521],[22,728,145],[13,868,215]]) {
    const query=`?seed=${seed}&topic=river&mode=map`;
    const {target}=makeRound(features,parseRound(query)).questions[0];
    await page.goto(base+'/'+query);
    if (x>830) await page.tap('#east');
    const before=await page.locator('#map').getAttribute('viewBox');
    await tapAt(page,{x,y});
    await expect(page.locator('#map')).not.toHaveAttribute('viewBox',before);
    await expect(page.locator('progress')).toHaveAttribute('value','0');
    await expect(page.locator('.reference-name,.caption,.selected-river')).toHaveCount(0);
    await page.tap('#fit');
    await page.tap('#in');
    if (x>830) await page.tap('#east');
    await tapAt(page,{x:target.x+3,y:target.y-2});
    await expect(page.locator('.feedback.yes')).toContainText(target.name);
  }
});

async function playThrough(page, misses, mouse = false) {
  const config = parseRound(new URL(page.url()).search);
  const {questions} = makeRound(features,config);
  const incorrect = [];
  for (const q of questions) {
    const wrong = misses(q);
    await expect(page.locator('#intro b .sr-only')).toHaveText(`Întrebarea ${q.number} din ${config.count}`);
    await expect(page.locator('#intro b [aria-hidden]')).toHaveText(`${q.number} / ${config.count}`);
    await expect(page.locator('#map .place')).toHaveCount(0);
    const eligible = q.mode === 'name' ? q.choices : (config.count === 20 ? questions.map(item => item.target) : quizFeatures);
    const picked = wrong ? eligible.find(f => f !== q.target && f.type === q.target.type) : q.target;
    if (wrong) incorrect.push([q,picked]);
    if (q.mode === 'name') {
      await expect(page.locator('[data-choice]')).toHaveCount(4);
      await page.locator(`[data-choice="${picked.id}"]`)[mouse ? 'click':'tap']();
    } else if (config.count === 20) {
      const marker = questions.find(item => item.target === picked).marker;
      await page.locator(`[data-number="${marker}"] text`)[mouse ? 'click':'tap']();
    } else {
      await page.tap('#fit');
      if (mouse) {
        const pt = await page.locator('#map').evaluate((svg,{x,y})=>{
          const p = new DOMPoint(x,y).matrixTransform(svg.getScreenCTM());
          return [p.x,p.y];
        },picked);
        await page.mouse.click(...pt);
      } else await tapAt(page,picked);
    }
    await expect(page.locator(wrong ? '.feedback.no' : '.feedback.yes')).toContainText(q.target.name,{timeout:1400});
    await expect(page.locator('.clue')).toBeVisible();
    await expect(page.locator('progress')).toHaveAttribute('value',String(q.number));
    await expect(page.locator(({city:'.selected-city',river:'.selected-river',area:'.selected-area'})[q.target.type])).toHaveCount(1);
    await fits(page);
    await page.locator('#next')[mouse ? 'click':'tap']();
  }
  await expect(page.locator('#intro h1')).toHaveText(`Rezultat: ${config.count - incorrect.length} / ${config.count}`);
  if (!incorrect.length) await expect(page.locator('#intro h2')).toContainText('corecte');
  for (const [q, given] of incorrect) {
    await expect(page.locator('#panel h2')).toContainText(q.target.name);
    await expect(page.locator('#panel')).toContainText(given.name);
    await expect(page.locator('.cross')).toHaveCount(1);
    if (incorrect.length > 1) await page.tap('#forward');
  }
}

for (const [width,count,mode] of [[320,5,'both'],[375,10,'both'],[430,20,'both'],[1280,10,'map'],[1280,20,'name']]) {
  test(`finish ${count} questions at ${width} with ${mode} prompts`, async ({page}) => {
    await page.setViewportSize({width,height:width===320 ? 640 : 840});
    await page.goto(`${base}/?seed=32&n=${count}&mode=${mode}`);
    await playThrough(page, q => count !== 5 && q.number % 3 === 0, width >= 930);
  });
}
for (const type of types) for (const mode of ['map','name']) {
  test(`correct and wrong ${type} answers, ${mode}`, async ({page}) => {
    await page.goto(`${base}/?seed=74&n=5&topic=${type}&mode=${mode}`);
    await playThrough(page,q=>q.number<3);
  });
}

test('copy from results, replay in a separate context, same ordered prompts, new answers', async ({browser,page,context}) => {
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto(`${base}/?seed=177&n=5&mode=name&score=5#private`);
  const read = p => p.locator('#intro h1,.choices button').allTextContents();
  const prompts = [];
  for (let i=0; i<5; i++) {
    prompts.push(await read(page));
    await page.locator('.choices button').first().tap();
    await page.tap('#next');
  }
  await page.tap('#share');
  await expect(page.locator('#message')).toContainText('Link copiat');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toBe(`${base}/?seed=177&n=5&topic=all&mode=name`);
  const fresh = await browser.newPage();
  try {
    await fresh.goto(link);
    await expect(fresh.locator('#intro')).toContainText('Scor: 0');
    for (const prompt of prompts) {
      expect(await read(fresh)).toEqual(prompt);
      await fresh.locator('.choices button').last().click();
      await fresh.click('#next');
    }
  } finally { await fresh.close(); }
});

test('keyboard focus follows the final long choice to the visible result action at 200%', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  await page.goto(`${base}/?seed=6&n=5&topic=area&mode=name`);
  await enlarge(page);
  for (let i=1;i<=5;i++) {
    await page.locator('[data-choice]').last().focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#next')).toBeFocused();
    await expect(page.locator('#next')).toBeInViewport({ratio:1});
    await fits(page);
    if (i===5) await expect(page.locator('#next')).toHaveAccessibleName('Vezi rezultatul');
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('#intro h1')).toContainText('Rezultat:');
  await fits(page);
});

test('a second Next tap cannot answer, pan or zoom the new question', async ({page}) => {
  for (const [width,height,n,topic,delay,seed] of [
    [375,667,5,'all',200,3], [320,568,5,'all',150,3],
    [375,667,5,'city',150,3], [375,667,5,'river',200,3],
    [390,664,10,'all',150,7], [412,732,10,'all',200,7],
    [320,568,20,'all',200,3]
  ]) {
    const query = `?seed=${seed}&n=${n}&topic=${topic}&mode=both`;
    const [q] = makeRound(features,parseRound(query)).questions;
    await page.setViewportSize({width,height});
    await page.goto(base+'/'+query);
    if (q.mode==='name') await page.tap(`[data-choice="${q.target.id}"]`);
    else if (q.marker) await page.tap(`[data-number="${q.marker}"] text`);
    else await tapAt(page,q.target);
    await expect(page.locator('.feedback.yes')).toBeVisible();
    const box = await renderedBox(page.locator('#next'));
    const tap = (offset=0) => page.touchscreen.tap(box.x+box.width/2+offset,box.y+box.height/2);
    await tap();
    const map = page.locator('#map');
    const view = await map.getAttribute('viewBox');
    await page.waitForTimeout(delay);
    await tap(delay===150 ? 4 : 0);
    await expect(page.locator('#intro b [aria-hidden]')).toHaveText(`2 / ${n}`);
    await expect(page.locator('progress')).toHaveAttribute('value','1');
    await expect(page.locator('#intro')).toContainText('Scor: 1');
    await expect(page.locator('.feedback')).toHaveCount(0);
    await expect(page.locator('#hint')).toBeEmpty();
    await expect(map).toHaveAttribute('viewBox',view);
    if (q.mode==='name') {
      await map.focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
    } else await page.locator('[data-choice]').last().tap();
    await expect(page.locator('progress')).toHaveAttribute('value','2');
  }
});

test('repeated start and retry taps leave the first question untouched', async ({page}) => {
  for (const [width,height,count,mode] of [
    [320,568,5,'both'],[375,667,5,'name'],[390,844,10,'map'],[430,932,5,'both'],
    [320,568,20,'map'],[375,667,20,'name'],[1280,800,20,'both'],[1280,800,5,'name']
  ]) {
    await page.setViewportSize({width,height});
    await page.goto(base);
    await page.tap('#quiz');
    await page.tap(`[data-count="${count}"]`);
    await page.tap(`[data-mode="${mode}"]`);
    await page.evaluate(()=>{ crypto.getRandomValues = values => { values[0]=4; return values; }; });
    const submit = async () => {
      if (await page.locator('[data-choice]').count()) await page.locator('[data-choice]').first().press('Enter');
      else {
        await page.focus('#map');
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Enter');
      }
    };
    for (const id of ['start','retry']) {
      const button = page.locator(`#${id}`);
      await button.scrollIntoViewIfNeeded();
      const box = await renderedBox(button);
      const x = box.x+box.width/2, y = box.y+box.height/2;
      const tap = () => width>=930 ? page.mouse.click(x,y) : page.touchscreen.tap(x,y);
      await tap();
      const view = await page.locator('#map').getAttribute('viewBox');
      await page.waitForTimeout(id==='start' ? 120 : 200);
      await tap();
      await expect(page.locator('#intro b [aria-hidden]')).toHaveText(`1 / ${count}`);
      await expect(page.locator('progress')).toHaveAttribute('value','0');
      await expect(page.locator('#hint')).toBeEmpty();
      await expect(page.locator('#map')).toHaveAttribute('viewBox',view);
      await expect(page.locator('.feedback')).toHaveCount(0);
      await submit();
      await expect(page.locator('progress')).toHaveAttribute('value','1');
      if (id==='start') for (let i=1;i<=count;i++) {
        await page.locator('#next').press('Enter');
        if (i<count) await submit();
      }
    }
  }
});

test('double-clicking the desktop final action cannot restart a perfect quiz', async ({page}) => {
  await page.setViewportSize({width:1280,height:800});
  const query = '?seed=3&n=5&topic=city&mode=name';
  await page.goto(base+'/'+query);
  for (const q of makeRound(features,parseRound(query)).questions) {
    await page.click(`[data-choice="${q.target.id}"]`);
    if (q.number<5) await page.click('#next');
  }
  const box = await renderedBox(page.getByRole('button',{name:'Vezi rezultatul'}));
  await page.mouse.dblclick(box.x+box.width/2,box.y+box.height/2,{delay:100});
  await expect(page.locator('#intro h1')).toHaveText('Rezultat: 5 / 5');
  await page.focus('#retry');
  await page.keyboard.press('Enter');
  await expect(page.locator('progress')).toHaveAttribute('value','0');
});

test('exam arrow keys reach every printed marker without following the answer key', async ({page}) => {
  await page.goto(`${base}/?seed=32&n=20&mode=map`);
  const map = page.locator('#map');
  for (let i=1;i<=20;i++) {
    await map.focus();
    const ordinal = i<=6 ? i : i<=12 ? i-6 : i-12;
    for (let j=0;j<ordinal;j++) await page.keyboard.press('ArrowRight');
    const locator = await page.locator('.key-focus').evaluate(node=>
      `translate(${node.getAttribute('cx')} ${node.getAttribute('cy')})`);
    expect(await page.locator(`[data-number="${i}"]`).getAttribute('transform')).toContain(locator);
    await page.keyboard.press('Enter');
    await expect(page.locator('#next')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  // No question in seed 32 has the same ordinal and printed number.
  await expect(page.locator('#intro h1')).toHaveText('Rezultat: 0 / 20');
});

for (const [seed,width,height] of [[7,375,667],[3,320,568],[32,375,667]]) {
  test(`double-tapping review navigation cannot replay exam ${seed}`, async ({page}) => {
    await page.setViewportSize({width,height});
    const query = `?seed=${seed}&n=20&mode=name`;
    await page.goto(base+'/'+query);
    const wrong = makeRound(features,parseRound(query)).questions.filter(q=>q.choices[0]!==q.target);
    for (let i=0;i<20;i++) {
      await page.locator('[data-choice]').first().tap();
      await page.tap('#next');
    }
    const index = seed===7 ? wrong.findIndex(q=>q.target.name==='Târgoviște') :
      wrong.findIndex((q,i)=>q.target.type==='city' && wrong[i+1]?.target.type==='river');
    expect(index).toBeGreaterThanOrEqual(0);
    for (let i=0;i<index;i++) await page.tap('#forward');
    await expect(page.locator('.feedback h2')).toContainText(wrong[index].target.name);
    const box = await renderedBox(page.locator('#forward'));
    const twice = () => page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    await twice();
    await page.waitForTimeout(200);
    await twice();
    await expect(page.locator('#intro h1')).toHaveText(`Rezultat: ${20-wrong.length} / 20`);
    await expect(page.locator('.feedback h2')).toContainText(wrong[index+2].target.name);
    await page.tap('#previous');
    await expect(page.locator('.feedback h2')).toContainText(wrong[index+1].target.name);
    await fits(page);
  });
}

test('all 57 courses remain aligned with cities without becoming answers or advance clues', async ({page}) => {
  await page.goto(base);
  const courses = () => page.locator('.river-course').evaluateAll(nodes=>nodes.map(n=>[n.dataset.id,n.getAttribute('d')]));
  const original = await courses();
  expect(original).toHaveLength(57);
  await page.tap('#fit');
  await toggleLayers(page,'river','area');
  await tapAt(page,rivers.find(r=>r.name==='Olt'));
  // The Olt also runs past Slatina. A nearby city may be selected, never the course.
  await expect(page.locator('.locator')).toHaveCount(0);
  await expect(page.locator('#panel h2')).not.toHaveText('Olt');
  await tapAt(page,cities.find(c=>c.name==='Arad'));
  await expect(page.locator('.water')).toContainText('Mureș');
  await page.tap('#in');
  await page.mouse.move(175,180);await page.mouse.down();await page.mouse.move(85,170);await page.mouse.up();
  expect(await courses()).toEqual(original);
  expect(await page.locator('#map').evaluate(svg=>[...svg.querySelectorAll('.town,.river-course')].every(el=>
    el.getScreenCTM().toString()===svg.getScreenCTM().toString()))).toBe(true);
  await page.tap('#fit');
  await toggleLayers(page,'river');
  expect(await courses()).toEqual(original);
  await toggleLayers(page,'river','city');
  await expect(page.locator('.river-course')).toHaveCount(0);
  await page.setViewportSize({width:1280,height:800});
  await page.tap('#quiz'); await page.tap('[data-topic="city"]');
  expect(await courses()).toEqual(original);
  for (const query of ['?seed=47&topic=city&mode=map','?seed=17&topic=city&mode=name','?seed=32&n=20&mode=both']) {
    await page.goto(base+'/'+query);
    expect(await courses()).toEqual(original);
    await expect(page.locator('.caption,.selected-river')).toHaveCount(0);
    if (query.includes('mode=map')) {
      await expect(page.locator('#intro h1')).toHaveText('Găsește orașul Buzău');
      await tapAt(page,cities.find(c=>c.name==='Buzău'));
      await expect(page.locator('.feedback.yes')).toBeVisible();
    } else await page.locator('[data-choice]').first().tap();
    expect(await courses()).toEqual(original);
  }
  await page.goto(`${base}/?seed=7&topic=river&mode=map`);
  await expect(page.locator('#intro h1')).toHaveText('Găsește râul Buzău');
});

async function insideMap(page,selector,verticalOnly=false) {
  const frame = await renderedBox(page.locator('#map[data-zoom]'));
  const boxes = await page.locator(selector).evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
  expect(boxes.length).toBeGreaterThan(0);
  for (const box of boxes) {
    expect(box.top).toBeGreaterThanOrEqual(frame.y-.1);
    expect(box.bottom).toBeLessThanOrEqual(frame.y+frame.height+.1);
    if (!verticalOnly) {
      expect(box.left).toBeGreaterThanOrEqual(frame.x-.1);
      expect(box.right).toBeLessThanOrEqual(frame.x+frame.width+.1);
    }
  }
}

test('southern exam badges and numerals fit on opening and after reset', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  for (const seed of [504,108,601,841]) {
    await page.goto(`${base}/?seed=${seed}&n=20&mode=both`);
    await expect(page.locator('.badge')).toHaveCount(20);
    await insideMap(page,'.number .badge,.number text');
    await page.tap('#in');
    await page.tap('#fit');
    await insideMap(page,'.number .badge,.number text');
  }
});

test('correct off-anchor river and relief taps keep the visible reach in place', async ({page}) => {
  await page.setViewportSize({width:375,height:667});
  const map = page.locator('#map');
  for (const [seed,topic,x,y] of [[42,'river',158,582],[64,'area',578,564]]) {
    await page.goto(`${base}/?seed=${seed}&n=5&topic=${topic}&mode=map`);
    await page.tap('#in'); await page.tap('#in');
    const box = await renderedBox(map);
    const [px,py] = await map.evaluate((svg,[x,y])=>{
      const pt = new DOMPoint(x,y).matrixTransform(svg.getScreenCTM());
      return [pt.x,pt.y];
    },[x,y]);
    const sx = px<166 ? 30 : 340, sy = box.y+box.height-30;
    await page.mouse.move(sx,sy);
    await page.mouse.down();
    await page.mouse.move(sx+166-px,sy+box.y+box.height/2-py,{steps:8});
    await page.mouse.up();
    const view = await map.getAttribute('viewBox');
    await tapAt(page,{x,y});
    await expect(page.locator('.feedback.yes')).toBeVisible();
    await expect(map).toHaveAttribute('viewBox',view);
    if (topic==='river') await insideMap(page,'.locator');
    else await expect(page.locator('.selected-area')).toBeInViewport();
  }
});

test('local-stream disclosure fits below a wrong city without resizing the map', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  for (const seed of [6,17,34]) {
    await page.goto(`${base}/?seed=${seed}&n=5&topic=city&mode=map`);
    const frame = await renderedBox(page.locator('#map[data-zoom]'));
    await tapAt(page,cities.find(f=>f.name==='Mediaș'));
    await expect(page.locator('.feedback.no .note')).toBeInViewport({ratio:1});
    await expect(page.locator('.feedback h2')).toBeInViewport({ratio:1});
    expect(await page.locator('#map').boundingBox()).toEqual(frame);
    expect(await page.evaluate(()=>scrollY)).toBe(0);
  }
});

test('short portrait openings hide west/east answers, frame complete marked features and rotate', async ({page}) => {
  const map = page.locator('#map');
  for (const [width,height,count] of [[320,568,5],[375,667,10],[430,932,5],[1280,800,10]]) {
    await page.setViewportSize({width,height});
    const open = (seed,mode,topic='city')=>page.goto(`${base}/?seed=${seed}&n=${count}&topic=${topic}&mode=${mode}`);
    await open(17,'map');
    await insideMap(page,'.outline',true);
    const view = await map.getAttribute('viewBox');
    await open(7,'map');
    await expect(map).toHaveAttribute('viewBox',view);
    await expect(page.locator('.selected-city,.selected-river,.caption')).toHaveCount(0);
    if (width<500) {
      expect(Number(await map.getAttribute('data-zoom'))).toBeGreaterThan(1);
      await page.tap('#west');
      await insideMap(page,'.town[data-id="23"]');
      await page.tap('#east');
      await insideMap(page,'.town[data-id="58"]');
    } else await insideMap(page,'.outline');
    await page.tap('#fit');
    await insideMap(page,'.outline');
    await expect(page.locator('progress')).toHaveAttribute('value','0');
    for (const seed of [7,17]) {
      await open(seed,'name');
      await insideMap(page,'.selected-city');
      await expect(page.locator('.selected-river,.caption')).toHaveCount(0);
    }
    await open(42,'name','river');
    await insideMap(page,'.selected-river,.locator');
    await insideMap(page,'.outline',true);
  }
  await page.setViewportSize({width:375,height:667});
  await page.goto(`${base}/?seed=7&topic=city&mode=map`);
  const dot = await renderedBox(page.locator('.town[data-id="19"]'));
  await page.mouse.move(dot.x+2,dot.y+2); await page.mouse.down();
  await page.mouse.move(10,dot.y+2,{steps:4}); await page.mouse.up();
  await insideMap(page,'.town[data-id="58"]');
  await expect(page.locator('progress')).toHaveAttribute('value','0');
  await page.setViewportSize({width:667,height:375});
  await expect(map).toHaveAttribute('data-zoom','1.00');
  await insideMap(page,'.outline');
  await page.tap('#explore'); await page.tap('#leave');
  await insideMap(page,'.outline');
});

test('exam retains the camera for hidden targets, recovers the next badge and keeps the same sheet', async ({page}) => {
  await page.goto(`${base}/?seed=32&n=20&mode=both`);
  const map = page.locator('#map');
  const markers = () => page.locator('.number').evaluateAll(nodes=>nodes.map(n=>[n.dataset.number,n.getAttribute('transform').split(' scale')[0]]));
  const sheet = await markers();
  expect(sheet).toHaveLength(20);
  await insideMap(page,'.badge');
  await page.tap('#in'); await page.tap('#in');
  const zoom = await map.getAttribute('viewBox');
  await page.getByRole('button',{name:'Turnu Măgurele'}).tap();
  await expect(map).toHaveAttribute('viewBox',zoom);
  await page.tap('#next');
  await expect(map).toHaveAttribute('viewBox',zoom);
  await expect(page.locator('.number.active')).toHaveCount(0);
  await page.tap('#fit');
  await page.tap('[data-number="4"] text');
  await page.tap('#in'); await page.tap('#in');
  const west = await map.getAttribute('viewBox');
  await page.tap('#next');
  await expect(map).not.toHaveAttribute('viewBox',west);
  await insideMap(page,'.number.active');
  expect(await markers()).toEqual(sheet);
  await page.tap('#fit');
  await insideMap(page,'.badge');
});

test('a western wrong tap reveals Sulina and stays legible in review', async ({page}) => {
  const query = '?seed=7&n=5&topic=city&mode=map';
  await page.goto(base+'/'+query);
  const map = page.locator('#map');
  const frame = await renderedBox(map);
  const west = cities.find(c=>c.name==='Sânnicolau Mare');
  await page.tap('#west');
  await tapAt(page,west);
  await expect(page.locator('.feedback h2')).toHaveText('Sulina');
  await insideMap(page,'.cross,.selected-city');
  expect(await map.boundingBox()).toEqual(frame);
  await page.tap('#next');
  for (const q of makeRound(features,parseRound(query)).questions.slice(1)) {
    await page.tap('#fit');
    await tapAt(page,q.target);
    await page.tap('#next');
  }
  await expect(page.locator('#intro h1')).toHaveText('Rezultat: 4 / 5');
  await expect(page.locator('.feedback')).toContainText(west.name);
  await insideMap(page,'.cross,.selected-city');
  await expect(page.locator('.river-course')).toHaveCount(rivers.length);
});

test('help and clipboard preserve the current answer and zoom, not the shared attempt', async ({page,context,browser}) => {
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto(`${base}/?seed=7&n=5&topic=city&mode=name`);
  const view = () => page.locator('#map').getAttribute('viewBox');
  const initial = await view();
  const choices = await page.locator('[data-choice]').allTextContents();
  await page.getByRole('button',{name:'Sulina',exact:true}).tap();
  await page.tap('#in');
  const zoom = await view();
  expect(zoom).not.toBe(initial);
  const read = () => page.locator('#intro,.feedback').allTextContents();
  const status = await read();
  await expect(page.locator('#announcement')).toContainText('Corect!');
  await expect(page.locator('.feedback[role="status"],[aria-live] .feedback')).toHaveCount(0);
  await page.tap('#menu');
  await page.getByText('Ajutor',{exact:true}).tap();
  await expect(page.locator('details p').first()).toBeVisible();
  await page.tap('#share');
  await expect(page.locator('#message')).toContainText('Link copiat');
  const link = await page.evaluate(()=>navigator.clipboard.readText());
  await page.tap('#close');
  expect(await view()).toBe(zoom);
  expect(await read()).toEqual(status);
  const fresh = await browser.newPage({viewport:page.viewportSize()});
  try {
    await fresh.goto(link);
    await expect(fresh.locator('#map')).toHaveAttribute('viewBox',initial);
    await expect(fresh.locator('#intro')).toContainText('Scor: 0');
    await expect(fresh.locator('progress')).toHaveAttribute('value','0');
    expect(await fresh.locator('[data-choice]').allTextContents()).toEqual(choices);
  } finally { await fresh.close(); }
});
