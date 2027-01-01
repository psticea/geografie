/*
 * I match a name to a place or a place to a name; each choice adds one reviewed answer.
 * First question: [1 / 5] [Găsește Arad] [unlabelled map]; a filled strip tracks answers.
 * Finish: a score and a map of each mistake replace the questions.
 * Skill: distinguish nearby places by relative position, contours and drainage.
 * Depth: trace a tributary to its basin to distinguish towns even as the sample changes.
 * Tap a place or a choice to answer, advance to continue; drag/pinch to inspect the map.
 */
export const types = ['city', 'river', 'area'];

function randomSource(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(values, random) {
  const copy = values.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function parseRound(search) {
  const params = new URLSearchParams(search);
  const seed = params.get('seed');
  const count = Number(params.get('n') ?? 5);
  const topic = params.get('topic') ?? 'all';
  const mode = params.get('mode') ?? 'both';
  if (!/^\d{1,10}$/.test(seed) || Number(seed) > 0xffffffff ||
      ![5, 10, 20].includes(count) || !['all', ...types].includes(topic) ||
      !['both', 'map', 'name'].includes(mode)) return null;
  return { seed: Number(seed), count, topic: count === 20 ? 'all' : topic, mode };
}

export function roundUrl(base, { seed, count, topic, mode }) {
  const url = new URL(base);
  url.hash = '';
  url.search = new URLSearchParams({ seed, n: count, topic, mode });
  return url.href;
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function makeRound(features, config) {
  const { seed, count, topic, mode } = config;
  const random = randomSource(seed);
  const exam = count === 20;
  // Filter after the seeded shuffle to preserve existing city/area replay order.
  const pools = Object.fromEntries(types.map(type => [
    type, shuffle(features.filter(f => f.type === type), random).filter(f => !f.local)
  ]));
  const order = [];
  if (exam) {
    for (const type of types) order.push(...Array(type === 'area' ? 8 : 6).fill(type));
  } else {
    while (order.length < count) order.push(...(topic === 'all' ? shuffle(types, random) : [topic]));
    order.length = count;
  }
  const selected = [];
  const flip = random() < .5 ? 0 : 1;
  // A prompt's progress number must not give away its marker on the exam sheet.
  const markers = exam ? types.flatMap(t => shuffle(
    order.flatMap((type, i) => type === t ? [i + 1] : []), random
  )) : [];
  const questions = order.map((type, i) => {
    const pool = pools[type];
    // Leave room for numbered pointers on small screens, without a fixed exam shortlist.
    let index = exam ? pool.findIndex(f => selected.every(other => distance(other, f) >= 103)) : 0;
    if (index < 0) {
      const gaps = pool.map(f => Math.min(...selected.map(other => distance(f, other))));
      index = gaps.indexOf(Math.max(...gaps));
    }
    const [target] = pool.splice(index, 1);
    selected.push(target);
    const distractors = shuffle(features.filter(f => f.type === type && f !== target), random).filter(f => !f.local);
    const choices = shuffle([target, ...distractors.slice(0, 3)], random);
    return { number: i + 1, marker: markers[i], target, choices, mode: mode === 'both' ? ((i + flip) % 2 ? 'name' : 'map') : mode };
  });
  return { config, questions, answers: [], index: 0 };
}

export function answer(round, feature) {
  const question = round.questions[round.index];
  if (!question || round.answers.length !== round.index || feature.local || feature.type !== question.target.type) return round;
  if (question.mode === 'name' && !question.choices.includes(feature)) return round;
  if (round.config.count === 20 && question.mode === 'map' &&
      !round.questions.some(q => q.target === feature)) return round;
  return { ...round, answers: [...round.answers, feature] };
}

export function advance(round) {
  return round.answers.length > round.index ? { ...round, index: round.index + 1 } : round;
}

export function mistakes(round) {
  return round.questions.slice(0, round.answers.length).filter((q, i) => q.target !== round.answers[i]);
}
