import test from 'node:test';
import assert from 'node:assert/strict';
import { features, quizFeatures } from '../public/atlas.js';
import { makeRound, answer, advance, mistakes, parseRound, roundUrl, types } from '../public/quiz.js';
import { nearest, positionNumbers } from '../public/map.js';
import { clue, referenceCity, referenceRivers } from '../public/clues.js';

test('all quiz targets have a geographic cue, including neighbouring places', () => {
  const cues = new Map(quizFeatures.map(f=>[`${f.type}:${f.name}`,clue(f)]));
  for (const [name,cue] of cues) {
    assert.ok(cue && !cue.includes('undefined'),name);
    assert.notEqual(cue,name.split(':')[1]);
  }
  assert.match(cues.get('city:Deva'),/Mureș.*nord de Hunedoara/);
  assert.match(cues.get('river:Brațul Sulina'),/între Chilia și Sfântu Gheorghe/);
  assert.match(cues.get('area:Grupa Parâng'),/Jiului și Oltului/);
});

test('Danube clues preserve the atlas name but use natural Romanian; comparisons name the right town', () => {
  const river = quizFeatures.find(f=>f.name==='Dunărea');
  const towns = quizFeatures.filter(f=>f.rivers?.includes(river));
  assert.equal(towns.length,11);
  for (const town of towns) assert.match(clue(town),/^Pe Dunăre[, ]/);
  const satuMare = quizFeatures.find(f=>f.name==='Satu Mare');
  const carei = referenceCity(satuMare);
  assert.ok(satuMare.x>carei.x && satuMare.y<carei.y);
  assert.match(clue(satuMare),/nord-est de Carei/);
  for (const name of ['Brațul Sulina','Călmățui']) {
    // The clue refers to waterways, not their namesake towns.
    assert.equal(referenceCity(quizFeatures.find(f=>f.name===name)),undefined);
  }
});

test('clue comparisons distinguish namesakes and the rivers bounding relief', () => {
  const find = (type,name)=>quizFeatures.find(f=>f.type===type && f.name===name);
  for (const [water,town] of [['Timiș','Lugoj'],['Bega','Timișoara']]) {
    const river = find('river',water), city = referenceCity(river);
    assert.equal(city.name,town);
    assert.ok(city.rivers.includes(river));
  }
  for (const [area,expected] of [
    ['Subcarpații Moldovei',['Siret','Moldova','Trotuș']],
    ['Grupa Parâng',['Jiu','Olt']],
    ['Câmpia Transilvaniei',['Someș','Mureș']]
  ]) {
    assert.deepEqual(referenceRivers(find('area',area)).map(r=>r.name),expected);
  }
  for (const f of quizFeatures) {
    const city = referenceCity(f);
    if (city) assert.ok(clue(f).split(', nu ')[0].includes(city.name),f.name);
    for (const river of referenceRivers(f)) assert.ok(quizFeatures.includes(river),f.name);
  }
});

test('mixed and filtered short quizzes vary by seed, not by mistakes or score', () => {
  for (const count of [5,10]) for (const topic of ['all', ...types]) {
    const orders = new Set();
    for (let seed=0;seed<32;seed++) {
      const config = {seed,count,topic,mode:'both'};
      const link = new URL(roundUrl('https://example.org/',config));
      let right = makeRound(features,config), wrong = makeRound(features,parseRound(link.search));
      const ids = right.questions.map(q=>q.target.id);
      orders.add(ids.join());
      assert.equal(new Set(ids).size,count);
      assert.deepEqual(new Set(right.questions.map(q=>q.target.type)),new Set(topic==='all'?types:[topic]));
      for (let i=0;i<count;i++) {
        const q = right.questions[i];
        assert.deepEqual(q,wrong.questions[i]);
        right = advance(answer(right,q.target));
        wrong = advance(answer(wrong,q.choices.find(f=>f!==q.target)));
      }
      assert.equal(mistakes(right).length,0);
      assert.equal(mistakes(wrong).length,count);
    }
    assert.equal(orders.size,32);
  }
});

test('replay carries only the questions, not the answers or previous query', () => {
  const config = { count: 20, topic: 'all', mode: 'both', seed: 0 };
  const first = makeRound(features, config);
  const played = advance(answer(first, first.questions[0].target));
  const link = new URL(roundUrl('https://example.org/?score=1#private', played.config));
  assert.equal(link.search, '?seed=0&n=20&topic=all&mode=both');
  assert.equal(link.hash, '');
  assert.deepEqual(makeRound(features, parseRound(link.search)), first);
  assert.equal(parseRound('?seed=-1&n=5'), null);
  assert.equal(parseRound('?seed=3&n=21'), null);
});

test('no supplementary stream can be submitted as a river answer', () => {
  const round = makeRound(features, {count:5, seed:7, mode:'map', topic:'river'});
  const local = features.filter(f=>f.local);
  assert.equal(local.length,19);
  for (const stream of local) assert.equal(answer(round,stream),round);
});

test('five, ten and twenty questions: immediate, immutable feedback; only advance moves on', () => {
  for (const count of [5, 10, 20]) {
    let round = makeRound(features, { count, topic: 'all', mode: 'both', seed: 42 });
    for (const q of round.questions) {
      assert.equal(advance(round), round);
      const wrong = q.mode === 'name' ? q.choices.find(f => f !== q.target) :
        (count === 20 ? round.questions.map(q => q.target) : features)
          .find(f => f.type === q.target.type && f !== q.target);
      round = answer(round, q.number % 2 ? wrong : q.target);
      assert.equal(round.index, q.number - 1);
      assert.equal(answer(round, q.target), round);
      round = advance(round);
    }
    assert.equal(round.index, count);
    assert.deepEqual(mistakes(round), round.questions.filter(q => q.number % 2));
  }
});

test('exam badge outlines clear the reset frame and each other on small screens', () => {
  for (const seed of [5,32,108,242,324,504,601,709,841,1011]) {
    const {questions} = makeRound(features,{seed,count:20,topic:'all',mode:'both'});
    for (const width of [298,302,320,375]) {
      const pixel = 1160/width;
      const markers = positionNumbers(questions,pixel);
      for (const [i,m] of markers.entries()) {
        const room = Math.min(m.x+18,1142-m.x,m.y+10,820-m.y)/pixel;
        assert.ok(room >= (m.number>12 ? 11 : 10)+1.25,`clipped badge ${m.number}, seed ${seed}`);
        for (const n of markers.slice(i+1)) {
          const dx = Math.abs(m.x-n.x)/pixel, dy = Math.abs(m.y-n.y)/pixel;
          const gap = m.number>12 ? Math.hypot(dx,dy)-22 : n.number>12 ?
            Math.hypot(Math.max(0,dx-10),Math.max(0,dy-10))-11 : Math.max(dx,dy)-20;
          assert.ok(gap>=1.4,`badges ${m.number} and ${n.number}, seed ${seed} at ${width}`);
        }
      }
    }
  }
});

test('200 seeds: balanced, finishable exams; matching locations beats repeated and random guesses', () => {
  const seen = new Set(), orders = new Set();
  const wins = { match: 0, first: 0, random: 0, longest: 0 };
  for (let seed = 0; seed < 200; seed++) {
    let round = makeRound(features, { count: 20, topic: 'all', mode: 'both', seed });
    const targets = round.questions.map(q => q.target);
    assert.deepEqual(types.map(t => targets.filter(f => f.type === t).length), [6, 6, 8]);
    assert.equal(new Set(targets).size, 20);
    const markers = positionNumbers(round.questions, 1160/298);
    for (const m of markers) {
      const choices = targets.filter(f => f.type === m.target.type);
      assert.equal(nearest(m,choices,1160/298,markers)[0], m.target, `marker ${m.number}, seed ${seed}`);
      for (const n of markers) if (n !== m && (n.target.type !== 'area' || m.target.type !== 'area')) {
        assert.ok(Math.max(Math.abs(m.x-n.x), Math.abs(m.y-n.y)) * 298/1160 >= 20,
          `overlapping labels ${m.number} and ${n.number}, seed ${seed}`);
      }
    }
    orders.add(targets.map(f => f.id).join());
    for (const q of round.questions) {
      const choices = q.mode === 'name' ? q.choices : targets.filter(f => f.type === q.target.type);
      assert.ok(q.choices.every(f=>quizFeatures.includes(f)));
      assert.ok(choices.includes(q.target));
      assert.equal(new Set(choices).size, choices.length);
      const guesses = {
        match: q.target, first: choices[0], random: choices[(seed * 17 + q.number * 31) % choices.length],
        longest: choices.reduce((a,b) => a.name.length > b.name.length ? a : b)
      };
      for (const [bot, guess] of Object.entries(guesses)) {
        const result = answer(round, guess);
        assert.equal(result.answers.length, q.number);
        if (result.answers.at(-1) === q.target) wins[bot]++;
      }
      round = advance(answer(round, guesses.match));
    }
    assert.equal(mistakes(round).length, 0);
    assert.equal(round.index, 20);
    for (const topic of types) {
      for (const q of makeRound(features, {seed, count: 10, topic, mode: 'map'}).questions) {
        assert.equal(q.target.type, topic);
        seen.add(q.target);
      }
    }
  }
  assert.deepEqual(seen,new Set(quizFeatures));
  assert.equal(orders.size, 200);
  assert.ok(wins.match > 1.2 * Math.max(wins.first, wins.random, wins.longest));
});
