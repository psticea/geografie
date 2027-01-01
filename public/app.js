import { cities, features, quizFeatures } from './atlas.js';
import { createMap } from './map.js';
import { makeRound, parseRound, roundUrl, answer, advance, mistakes, types } from './quiz.js';

const $ = selector => document.querySelector(selector);
const names = { city:'Orașe', river:'Râuri', area:'Relief', all:'Toate' };
const singular = { city:'oraș', river:'râu', area:'zonă de relief' };
const findType = { city:'orașul', river:'râul', area:'zona de relief' };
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
const icon = path => `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const symbol = type => `<i class="symbol ${type}" aria-hidden="true">${{
  city:'<svg width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/></svg>',
  river:icon('M2 18C6 5 16 19 22 6'),
  area:icon('M3 8L12 3L21 7L19 17L10 21L3 16Z')
}[type]}</i>`;
const water = (f, landmark = false) => f.rivers?.length ? `<p class="water">${symbol('river')}${landmark ? (f.rivers.length === 1 ? 'Râu: ' : 'Râuri: ') : ''}${f.rivers.map(r => r.name).join(' · ')}</p>
  ${f.rivers.some(r=>r.local) ? '<p class="note">Reper local · traseu schematic</p>' : ''}` : '';
const share = () => button('share',icon('M10 14C6 10 12 6 15 4A4 4 0 0 1 21 10L17 14M14 10C18 14 12 18 9 20A4 4 0 0 1 3 14L7 10')+'Copiază linkul','link') + '<div id="message" role="status"></div>';
const cross = icon('M5 5L19 19M5 19L19 5');
const tick = icon('M4 12L9 17L20 6');
const arrow = icon('M4 12H20M13 5L20 12L13 19');

function screen(next, keepScroll = false) {
  // Reserve the scrolled viewport before removing the toolbar or long answers.
  document.body.style.minHeight = keepScroll && window.scrollY ? `${Math.ceil(window.scrollY + window.innerHeight)}px` : '';
  state.screen = next;
  $('main').className = next;
  const exploring = next === 'explore';
  $('#explore').setAttribute('aria-pressed', exploring);
  $('#quiz').setAttribute('aria-pressed', !exploring);
  $('#index').hidden = !exploring;
  $('#hint').textContent = '';
  $('#step').replaceChildren();
}

function explore(keepZoom = false) {
  screen('explore');
  const { layers, selected, nearby } = state;
  intro.replaceChildren();
  panel.innerHTML = (selected ? `<div class="place-pair"><h2>${symbol(selected.type)}${selected.name}</h2>${water(selected)}</div>` : '') +
    `<p>${selected?.local ? 'Reper local · traseu schematic, doar pentru explorare.' : layers.length ? 'Atinge un loc pe hartă ca să-i afli numele.' : 'Activează un strat pentru a explora harta.'}</p>
    <div class="layers" role="group" aria-label="Straturi pe hartă"><h3>Straturi pe hartă</h3>${types.map(t =>
      `<button data-layer="${t}" aria-pressed="${layers.includes(t)}">${symbol(t)}${names[t]}<span class="toggle">${tick}</span></button>`).join('')}</div>` +
    (nearby.length ? `<div class="nearby"><b>În apropiere</b>${nearby.slice(0, 5).map(f =>
      `<button class="link" data-select="${f.id}">${symbol(f.type)}${f.name}</button>`).join('')}</div>` : '');
  map({ layers, selected, label:true, explore:true, options:features.filter(f => layers.includes(f.type)) }, keepZoom);
}

function setup() {
  screen('setup');
  const exam = state.count === 20;
  intro.innerHTML = '<h1>Pregătește testul</h1>';
  panel.innerHTML = `<h3>Număr de întrebări</h3>${options('count',{5:'5',10:'10',20:'20 · Examen'},state.count)}
    ${exam ? '<p>6 orașe, 6 râuri și 8 zone de relief pe o singură hartă numerotată.</p>' :
      `<h3>Temă</h3>${options('topic',names,state.topic)}`}
    <h3>Cum răspunzi?</h3>
    ${options('mode',{both:'Alternativ',map:'Pe hartă',name:'Aleg numele'},state.mode)}
    ${button('start','Începe testul'+arrow,'primary')}`;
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

function correctLocation(q, chosen, keepZoom = false) {
  const exam = state.round.config.count === 20;
  map({
    layers:exam ? ['river'] : q.target.type === 'city' ? ['city','river'] : [q.target.type],
    exam:exam ? state.round.questions : [], active:q.target, selected:q.target,
    label:!exam, incorrect:chosen === q.target ? null : chosen, options:[]
  }, keepZoom);
}

function correction(q, chosen) {
  const right = chosen === q.target;
  return `<div class="feedback ${right ? 'yes' : 'no'}" role="status">
    <strong>${right ? tick + ' Corect!' : `<span>${cross}Greșit.</span> Răspuns corect:`}</strong>
    <h2>${q.marker ? `${q.marker}. ` : ''}${q.target.name}</h2>
    ${right ? '' : `<p class="given">Ai ales: ${chosen.name}</p>`}
    ${water(q.target, true)}</div>`;
}

function play() {
  const { questions, answers, index, config } = state.round;
  if (index === questions.length) return results();
  const q = questions[index], f = q.target, chosen = answers[index];
  screen('play', Boolean(chosen));
  const exam = config.count === 20, find = q.mode === 'map';
  const prompt = find ? `Găsește ${findType[f.type]}: ${f.name}` : exam ? `Ce ${singular[f.type]} are numărul ${q.marker}?` :
    `Ce ${singular[f.type]} este ${f.type === 'area' ? 'marcată' : 'marcat'}?`;
  // Reserve the same map space for the question and its correction.
  const longNames = find ? f.name.length > 24 : q.choices.some(item => item.name.length > 24);
  $('main').classList.toggle('compact', !exam && longNames);
  $('main').classList.toggle('exam', exam);
  intro.innerHTML = `<div class="row"><b>Întrebarea ${q.number} / ${config.count}</b><span>Scor: ${answers.length - mistakes(state.round).length}</span></div>
    <progress aria-label="Răspunsuri date" max="${config.count}" value="${answers.length}"></progress>
    <h1>${prompt}</h1>`;
  if (chosen) {
    $('#step').innerHTML = button('next',(q.number === config.count ? 'Rezultat' : 'Următoarea')+arrow,'primary');
    panel.innerHTML = correction(q, chosen);
    correctLocation(q, chosen, true);
  } else {
    const candidates = exam ? questions.map(item => item.target) : quizFeatures;
    map({
      layers:exam ? ['river'] : f.type === 'city' ? ['city','river'] : [f.type],
      exam:exam ? questions : [], active:find ? null : f, selected:find ? null : f,
      assist:find && !exam, options:find ? candidates.filter(item => item.type === f.type) : []
    });
    $('#step').textContent = find ? `Atinge ${exam ? 'numărul' :
      {city:'punctul', river:'râul', area:'zona'}[f.type]}.` : 'Alege numele.';
    panel.innerHTML = find ? '' :
      `<div class="choices">${q.choices.map(item => `<button data-choice="${item.id}">${item.name}${icon('M9 5L16 12L9 19')}</button>`).join('')}</div>`;
  }
}

function results() {
  screen('results');
  const { answers, config } = state.round, wrong = mistakes(state.round), item = wrong[state.review];
  intro.innerHTML = `<h1>Rezultat: ${config.count - wrong.length} / ${config.count}</h1>
    ${item ? `<p>De revăzut: ${state.review+1} din ${wrong.length} · Întrebarea ${item.number}</p>` : `<h2>${tick}Toate răspunsurile sunt corecte!</h2>`}`;
  let review = '';
  if (item) {
    const given = answers[item.number - 1];
    correctLocation(item, given);
    review = correction(item, given);
    if (wrong.length > 1) review += '<div class="row">' + button('previous',arrow+'Înapoi') + button('forward','Înainte'+arrow,'primary') + '</div>';
  } else map({ layers:types, options:[] });
  panel.innerHTML = review + button('retry','Repetă testul',wrong.length > 1 ? 'link' : 'primary') +
    `<div class="result-links">${button('new','Test nou','link')}${share()}</div>`;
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
    ${state.screen === 'play' ? share() : ''}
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
    if (state.selected?.type === layer || (layer === 'river' && state.selected?.rivers?.length)) state.selected = null;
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
  if (e.detail === 0 && !control.isConnected) {
    const key = Object.keys(control.dataset)[0];
    const replacement = choice !== undefined ? '#next' : select !== undefined ? '#map' :
      key ? `[data-${key}="${control.dataset[key]}"]` : `#${control.id}`;
    $(replacement)?.focus({preventScroll:true});
  }
  if (['start','next','retry','previous','forward','new','quiz','explore'].includes(control.id) ||
      select !== undefined) window.scrollTo(0,0);
});
dialog.addEventListener('close', () => content.replaceChildren());

const shared = parseRound(location.search);
if (shared) start(shared); else explore();
