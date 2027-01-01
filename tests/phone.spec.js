import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test, expect } from '@playwright/test';
import { features, quizFeatures, cities, rivers, areas, subjectRivers } from '../public/atlas.js';
import { makeRound, parseRound, types } from '../public/quiz.js';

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
      (el.matches('button') && el.getBoundingClientRect().height < 44)))
    .map(el => el.textContent));
  expect(overflow).toEqual([]);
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

for (const [width,height] of [[320,568],[375,667],[430,932]]) {
  test(`crowded map answers, feedback and labels stay usable at ${width}`, async ({page}) => {
    await page.setViewportSize({width,height});
    const enter = seed => page.goto(`${base}/?seed=${seed}&n=5&topic=city&mode=map`);
    for (const [seed,name] of [[33,'Brăila'],[0,'Mediaș']]) {
      await enter(seed);
      await expect(page.locator('#intro h1')).toContainText(name);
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
    await page.tap('#index');
    await page.tap('[data-list="river"]');
    await page.getByRole('button',{name:'Brațul Sfântu Gheorghe',exact:true}).tap();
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
      if (await page.locator('.place').count()) {
        const text = await renderedBox(page.locator('.place'));
        const compass = await renderedBox(page.locator('.north'));
        expect(text.x>compass.x+compass.width || text.y>compass.y+compass.height).toBe(true);
        expect(text.width).toBeLessThan(width*.52);
      }
    }
  });
}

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
      for (const name of ['Arad','București','Iași','Timișoara']) {
        const city = cities.find(f => f.name === name);
        await tapAt(page, city);
        await expect(page.locator('h2').first()).toHaveText(name);
        await expect(page.locator('.water')).toContainText(city.rivers[0].name);
        await expect(page.locator('.selected-river').first()).toHaveAttribute('data-id', String(city.rivers[0].id));
      }
      await page.tap('[data-layer="city"]');
      await expect(page.locator('.town')).toHaveCount(0);
      await page.tap('[data-layer="area"]');
      await page.tap('#in');
      await expect(page.locator('#map')).toHaveAttribute('data-zoom','1.80');
      for (const name of ['Târnava Mare','Târnava Mică']) {
        await tapAt(page,rivers.find(f => f.name === name));
        await expect(page.locator('#panel h2')).toHaveText(name);
      }
      await page.tap('#fit');
      await page.tap('[data-layer="river"]');
      await page.tap('[data-layer="area"]');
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
  for (const type of types) {
    for (const t of types) {
      const toggle = page.locator(`[data-layer="${t}"]`);
      if ((await toggle.getAttribute('aria-pressed') === 'true') !== (t === type)) await toggle.tap();
    }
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
  await page.tap('[data-layer="river"]');
  await page.tap('[data-layer="area"]');
  const cdp = await page.context().newCDPSession(page);
  const box = await renderedBox(page.locator('#map[data-zoom]'));
  const x = box.x+(511+18)*box.width/1160, y = box.y+(376+10)*box.height/830;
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
    await page.tap('#start');
    await expect(page.locator('#intro b')).toHaveText(`Întrebarea 1 / ${count}`);
    const link = page.url();
    await playThrough(page, () => false);
    await page.tap('#retry');
    expect(page.url()).toBe(link);
    await expect(page.locator('#intro')).toContainText('Scor: 0');
    await page.tap('#quiz');
    await page.tap('#leave');
  }
});

async function playThrough(page, misses, mouse = false) {
  const config = parseRound(new URL(page.url()).search);
  const {questions} = makeRound(features,config);
  const incorrect = [];
  for (const q of questions) {
    const wrong = misses(q);
    await expect(page.locator('#intro b')).toHaveText(`Întrebarea ${q.number} / ${config.count}`);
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
    } else if (mouse) {
      const box = await renderedBox(page.locator('#map[data-zoom]'));
      await page.mouse.click(box.x+(picked.x+18)*box.width/1160, box.y+(picked.y+10)*box.height/830);
    } else await tapAt(page,picked);
    await expect(page.locator(wrong ? '.feedback.no' : '.feedback.yes')).toContainText(q.target.name,{timeout:1400});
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
