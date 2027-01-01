import { cities, features, quizFeatures } from './atlas.js';
import { createMap } from './map.js';
import { makeRound, parseRound, roundUrl, answer, advance, mistakes, types } from './quiz.js';

const $ = selector => document.querySelector(selector);
const names = { city:'Orașe', river:'Râuri', area:'Relief', all:'Toate' };
const singular = { city:'orașul', river:'râul', area:'zona de relief' };
const intro = $('#intro'), panel = $('#panel'), dialog = $('#settings'), content = $('#content');
const state = {
  screen:'explore', layers:[...types], selected:cities.find(f => f.name === 'Arad'),
  count:5, topic:'all', mode:'both', round:null, review:0, nearby:[], sound:false
};
const map = createMap($('#map'), (feature, nearby) => {
  if (!feature) {
    $('#hint').textContent = 'Încearcă mai aproape.';
  } else if (state.screen === 'explore') {
    state.selected = feature;
    state.nearby = nearby.filter(f => f !== feature);
    explore(true);
  } else if (state.screen === 'play') submit(feature);
});

const button = (id, label, css = '') => `<button class="${css}" id="${id}">${label}</button>`;
const options = (key, choices, selected) => `<div class="segments">${Object.entries(choices).map(([value, label]) =>
  `<button data-${key}="${value}" aria-pressed="${selected == value}">${label}</button>`).join('')}</div>`;
const water = f => f.rivers?.length ? `<p class="water">${f.rivers.map(r => r.name).join(' · ')}</p>
  ${f.rivers.some(r=>r.local) ? '<p>Reper local · traseu schematic</p>' : ''}` : '';
const share = () => button('share','Copiază linkul','link') + '<div id="message" role="status"></div>';
const cross = '<span aria-hidden="true">×</span>';
const tick = '<span aria-hidden="true">✓</span>';

function screen(next) {
  state.screen = next;
  $('main').className = next;
  const exploring = next === 'explore';
  $('#explore').setAttribute('aria-pressed', exploring);
  $('#quiz').setAttribute('aria-pressed', !exploring);
  $('#index').hidden = !exploring;
  $('#hint').textContent = '';
}

function explore(keepZoom = false) {
  screen('explore');
  const { layers, selected, nearby } = state;
  intro.innerHTML = `<h1>România</h1>
    <div class="layers">${types.map(t => `<button data-layer="${t}" aria-pressed="${layers.includes(t)}">
      <i class="symbol ${t}"></i>${names[t]}</button>`).join('')}</div>`;
  panel.innerHTML = (selected ? `<h2>${selected.name}</h2>${water(selected)}` : '') +
    `<p>${selected?.local ? 'Reper local · traseu schematic, doar pentru explorare.' : layers.length ? 'Atinge harta pentru a afla un nume. Mărește imaginea pentru detalii.' : 'Alege un strat pentru a explora harta.'}</p>` +
    (nearby.length ? `<div class="nearby"><b>În apropiere</b>${nearby.slice(0, 5).map(f =>
      `<button class="link" data-select="${f.id}"><i class="symbol ${f.type}"></i>${f.name}</button>`).join('')}</div>` : '');
  map({ layers, selected, label:true, explore:true, options:features.filter(f => layers.includes(f.type)) }, keepZoom);
}

function setup() {
  screen('setup');
  const exam = state.count === 20;
  intro.innerHTML = '<h1>Quiz</h1>';
  panel.innerHTML = `<h3>Întrebări</h3>${options('count',{5:'5',10:'10',20:'20 · Examen'},state.count)}
    ${exam ? '<p>6 orașe, 6 râuri și 8 zone de relief pe o singură hartă numerotată.</p>' :
      `<h3>Temă</h3>${options('topic',names,state.topic)}`}
    <h3>Răspunzi pe hartă sau alegi un nume?</h3>
    ${options('mode',{both:'Ambele',map:'Pe hartă',name:'Nume'},state.mode)}
    ${button('start','Începe testul →','primary')}`;
  map({ layers:state.topic === 'all' || exam ? types : [state.topic], options:[] });
}

function start(config) {
  state.round = makeRound(features, config);
  state.review = 0;
  history.replaceState(null,'',roundUrl(location.href, config));
  play();
}

function submit(feature) {
  const updated = answer(state.round, feature);
  if (updated === state.round) return;
  state.round = updated;
  play();
  if (state.sound && window.AudioContext) {
    const audio = new AudioContext();
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.frequency.value = updated.questions[updated.index].target === feature ? 660 : 294;
    gain.gain.setValueAtTime(.045, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .15);
    osc.connect(gain).connect(audio.destination);
    osc.onended = () => audio.close();
    osc.start(); osc.stop(audio.currentTime + .16);
  }
}

function correctLocation(q, chosen) {
  const exam = state.round.config.count === 20;
  map({
    layers:exam ? ['river'] : q.target.type === 'city' ? ['city','river'] : [q.target.type],
    exam:exam ? state.round.questions : [], active:q.target, selected:q.target,
    label:!exam, incorrect:chosen === q.target ? null : chosen, options:[]
  });
}

function play() {
  const { questions, answers, index, config } = state.round;
  if (index === questions.length) return results();
  screen('play');
  const q = questions[index], f = q.target, chosen = answers[index];
  const exam = config.count === 20, find = q.mode === 'map';
  const prompt = find ? `Găsește ${singular[f.type]}: <strong>${f.name}</strong>` :
    `Cum se numește ${singular[f.type]} ${exam ? `cu nr. ${q.marker}` : (f.type === 'area' ? 'marcată' : 'marcat')}?`;
  intro.innerHTML = `<div class="row"><b>Întrebarea ${q.number} / ${config.count}</b><span>Scor: ${answers.length - mistakes(state.round).length}</span></div>
    <progress max="${config.count}" value="${answers.length}"></progress>
    <h1>${prompt}</h1>`;
  if (chosen) {
    const right = chosen === f;
    panel.innerHTML = `<div class="feedback ${right ? 'yes' : 'no'}" role="status">
      <strong>${right ? tick + ' Corect!' : cross + ' Ai ales ' + chosen.name + '.'}</strong>
      <h2>${right ? '' : 'Răspuns corect: '}${exam ? `${q.marker}. ` : ''}${f.name}</h2>${water(f)}</div>
      ${button('next',q.number === config.count ? 'Vezi rezultatul →' : 'Următoarea →','primary')}${share()}`;
    correctLocation(q, chosen);
  } else {
    const candidates = exam ? questions.map(item => item.target) : quizFeatures;
    map({
      layers:exam ? ['river'] : f.type === 'city' ? ['city','river'] : [f.type],
      exam:exam ? questions : [], active:find ? null : f, selected:find ? null : f,
      assist:find && !exam, options:find ? candidates.filter(item => item.type === f.type) : []
    });
    panel.innerHTML = (find ? `<p>Atinge ${exam ? 'numărul potrivit' :
      {city:'punctul', river:'cursul de apă', area:'zona'}[f.type]} pe hartă.</p>` :
      `<div class="choices">${q.choices.map(item => `<button data-choice="${item.id}">${item.name}</button>`).join('')}</div>`) + share();
  }
}

function results() {
  screen('results');
  const { answers, config } = state.round, wrong = mistakes(state.round), item = wrong[state.review];
  intro.innerHTML = `<h1>Rezultat: ${config.count - wrong.length} / ${config.count}</h1>
    ${item ? `<p>De revăzut: ${state.review+1} din ${wrong.length}</p>` : '<h2>Toate răspunsurile sunt corecte!</h2>'}`;
  let review = '';
  if (item) {
    const given = answers[item.number - 1];
    correctLocation(item, given);
    review = `<h2>${item.marker ?? item.number}. ${item.target.name}</h2>${water(item.target)}
      <p>${cross} Ai ales: ${given.name}</p>
      ${wrong.length > 1 ? '<div class="row">' + button('previous','← Înapoi') + button('forward','Înainte →') + '</div>' : ''}`;
  } else map({ layers:types, options:[] });
  panel.innerHTML = review + button('retry','Repetă testul','primary') + button('new','Test nou','link') + share();
}

function modal(title, html) {
  $('#dialog-title').textContent = title;
  content.innerHTML = html;
  dialog.showModal();
}
function openIndex(type = 'city') {
  modal('Index geografic', options('list',Object.fromEntries(types.map(t => [t,names[t]])),type) +
    `<div class="directory">${features.filter(f => f.type === type).sort((a,b) => a.name.localeCompare(b.name, 'ro'))
      .map(f => `<button data-select="${f.id}">${f.name}</button>`).join('')}</div>`);
}

async function copy() {
  const url = roundUrl(location.href,state.round.config);
  const message = $('#message');
  try {
    await navigator.clipboard.writeText(url);
    message.textContent = 'Link copiat. Testul începe de la zero.';
  } catch {
    message.innerHTML = '<label>Copiază acest link:<input readonly></label>';
    const field = message.querySelector('input');
    field.value = url;
    field.select();
  }
}

function leave(destination) {
  if (state.screen === 'play') {
    modal('Închei testul?',`<p>Vei pierde răspunsurile din această încercare.</p>
      ${button('resume','Continuă testul','primary')}${button('leave','Ieși din test','link')}`);
    $('#leave').onclick = () => { dialog.close(); destination(); };
  } else destination();
}

const actions = {
  menu:() => modal('Meniu', `<label class="check"><input type="checkbox" id="sound" ${state.sound ? 'checked' : ''}>Sunet la răspuns</label>
    <h3>Cum folosești harta</h3><p>Mărește cu două degete sau cu +. Trage harta pentru a te deplasa. Folosește săgețile și Enter dacă ai o tastatură.</p>
    <p>Pe harta de examen, un punct indică un oraș, o săgeată indică un râu, iar o suprafață umbrită indică o zonă de relief.</p>`),
  close:() => dialog.close(), resume:() => dialog.close(),
  sound:() => { state.sound = $('#sound').checked; },
  index:() => openIndex(),
  explore:() => leave(() => { history.replaceState(null,'',location.pathname); explore(); }),
  quiz:() => leave(() => { history.replaceState(null,'',location.pathname); setup(); }),
  start:() => start({ count:state.count, topic:state.count === 20 ? 'all' : state.topic,
    mode:state.mode, seed:crypto.getRandomValues(new Uint32Array(1))[0] }),
  next:() => { state.round = advance(state.round); play(); },
  share:copy, retry:() => start(state.round.config),
  new:() => { history.replaceState(null,'',location.pathname); setup(); },
  previous:() => { state.review = (state.review || mistakes(state.round).length) - 1; results(); },
  forward:() => { state.review = (state.review + 1) % mistakes(state.round).length; results(); }
};

document.addEventListener('click', e => {
  const control = e.target.closest('button, input');
  if (!control) return;
  const { layer, select, list, choice, count, mode, topic } = control.dataset;
  if (layer) {
    state.layers = state.layers.includes(layer) ? state.layers.filter(t => t !== layer) : [...state.layers,layer];
    state.selected = null;
    state.nearby = [];
    explore(true);
  } else if (select !== undefined) {
    dialog.close();
    state.selected = features[select];
    if (!state.layers.includes(state.selected.type)) state.layers.push(state.selected.type);
    state.nearby = [];
    explore();
  } else if (list) openIndex(list);
  else if (choice !== undefined) submit(features[choice]);
  else if (count || mode || topic) {
    if (count) state.count = Number(count);
    if (mode) state.mode = mode;
    if (topic) state.topic = topic;
    setup();
  } else actions[control.id]?.();
  if (['start','next','retry','previous','forward','new','quiz','explore'].includes(control.id) ||
      choice !== undefined || select !== undefined) window.scrollTo(0,0);
});

const shared = parseRound(location.search);
if (shared) start(shared); else explore();
