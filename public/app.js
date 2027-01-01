import { cities, rivers, features, quizFeatures } from './atlas.js';
import { createMap } from './map.js';
import { clue, referenceCity, referenceRivers } from './clues.js';
import { makeRound, parseRound, roundUrl, answer, advance, mistakes, types } from './quiz.js';

const $ = selector => document.querySelector(selector);
const names = { all:'Toate', city:'Orașe', river:'Râuri', area:'Relief' };
const singular = { city:'oraș', river:'râu', area:'zonă de relief' };
const ambiguous = new Set(cities.filter(c => rivers.some(r => r.name === c.name)).map(c => c.name));
const intro = $('#intro'), panel = $('#panel'), dialog = $('#settings'), content = $('#content');
const state = {
  screen:'explore', layers:[...types], selected:null,
  count:5, topic:'all', mode:'both', round:null, review:0, nearby:[], sound:false
};
const map = createMap($('#map'), (feature, nearby, point, keyboard) => {
  if (!feature) {
    $('#hint').textContent = 'Încearcă mai aproape.';
  } else if (state.screen === 'explore') {
    state.selected = feature;
    state.nearby = nearby.filter(f => f !== feature);
    explore(true);
  } else if (state.screen === 'play') submit(feature, point, keyboard);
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
const note = f => f.local || f.rivers?.some(r=>r.local) ? '<p class="note">Reper local · traseu schematic</p>' : '';
const shortcut = f => `<button data-select="${f.id}">${symbol(f.type)}${f.name}</button>`;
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
  $('#layers').hidden = !exploring;
  $('#hint').textContent = '';
  $('#step').replaceChildren();
  $('#announcement').textContent = '';
}

function openLayers() {
  modal('Straturi pe hartă',`<div class="layers">${types.map(t =>
    `<button data-layer="${t}" aria-pressed="${state.layers.includes(t)}">${symbol(t)}${names[t]}<span class="toggle">${tick}</span></button>`).join('')}</div>
    <p>Cu orașele pe hartă, râurile rămân repere chiar dacă nu le poți selecta.</p>`);
}

function discoveries(options, selected, nearby) {
  const candidates = options.filter(f => f!==selected && !selected?.rivers?.includes(f));
  if (!selected) {
    const examples = ['Deva','Mureș'];
    return examples.map(name=>candidates.find(f=>f.name===name)).filter(Boolean);
  }
  const distance = f => Math.hypot(f.x-selected.x, f.y-selected.y);
  const closest = candidates.filter(f=>distance(f)<120).sort((a,b)=>distance(a)-distance(b));
  const related = closest.filter(c=>c.rivers?.includes(selected));
  const suggestions = [...nearby.filter(f=>candidates.includes(f)), ...related, ...closest];
  // Keep one useful next stop visible even if rivers overlap the town dot.
  const town = suggestions.find(f=>f.type==='city');
  const first = town ?? suggestions[0];
  const second = suggestions.find(f=>f!==first && f.name.length+first.name.length<24);
  return [first,second].filter(Boolean);
}

function explore(keepZoom = false, focus = false) {
  screen('explore');
  const { layers, selected, nearby } = state;
  const options = features.filter(f => layers.includes(f.type));
  const suggestions = discoveries(options,selected,nearby);
  const landmarksOnly = layers.includes('city') && !layers.includes('river');
  intro.replaceChildren();
  panel.innerHTML = (selected ? `<div class="place-pair"><h2>${symbol(selected.type)}${selected.name}</h2>
    ${selected.rivers?.length ? `<div class="water">${landmarksOnly
      ? symbol('river')+selected.rivers.map(r=>r.name).join(' · ') : selected.rivers.map(shortcut).join('')}</div>` : ''}
    ${note(selected)}</div>` :
    `<h2>${layers.length ? 'Atinge un loc pe hartă' : 'Deschide „Straturi” ca să alegi ce vezi.'}</h2>`) +
    (landmarksOnly ? '<p class="note">Râurile sunt repere. Activează „Râuri” ca să le selectezi.</p>' :
      !selected && layers.length ? '<p class="guidance"><span>Trage harta ca să vezi și alte locuri.</span><span>Mărește harta pentru mai multe detalii.</span></p>' : '') +
    (suggestions.length ? `<div class="nearby"><span>${selected ? 'În apropiere' : 'Descoperă'}</span>${suggestions.map(shortcut).join('')}</div>` : '') +
    (selected?.type==='city' ? `<button class="recenter" data-select="${selected.id}">${icon('M12 2V6M12 18V22M2 12H6M18 12H22M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0')}Revino la ${selected.name}</button>` : '');
  map({ layers, selected, label:true, explore:true, options, focus }, keepZoom);
  if (selected) $('#announcement').textContent = $('.place-pair').innerText;
}

function setup() {
  screen('setup');
  const exam = state.count === 20;
  intro.innerHTML = '<h1>Pregătește testul</h1><p>Întrebările sunt alese la întâmplare.</p>';
  panel.innerHTML = `<h3>Câte întrebări?</h3>${options('count',{5:'5',10:'10',20:'20 · Examen'},state.count)}
    ${exam ? '<p>6 orașe, 6 râuri și 8 zone de relief pe o singură hartă numerotată.</p>' :
      `<h3>Ce exersezi?</h3>${options('topic',names,state.topic)}`}
    <h3>Cum răspunzi?</h3>
    <div class="modes">${options('mode',{both:'Ambele variante, pe rând',map:'Găsesc locul pe hartă',name:'Aleg numele din listă'},state.mode)}</div>
    ${button('start','Începe testul'+arrow,'primary')}`;
  map({ layers:state.topic === 'all' || exam ? types : [state.topic], options:[] });
}

function start(config) {
  state.round = makeRound(features, config);
  state.review = 0;
  state.taps = [];
  history.replaceState(null,'',roundUrl(location.href, config));
  play();
}

function submit(feature, point, keyboard) {
  const updated = answer(state.round, feature);
  if (updated === state.round) return;
  state.round = updated;
  if (point && feature.type !== 'city') {
    state.taps[updated.index] = { x:point.x, y:point.y, type:feature.type };
  }
  play();
  if (keyboard) $('#next').focus();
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
  const tap = state.taps[q.number-1];
  const incorrect = chosen === q.target ? null : tap ?? chosen;
  map({
    layers:exam ? ['river'] : [q.target.type],
    exam:exam ? state.round.questions : [], active:q.target, selected:q.target,
    label:!exam, feedback:true, incorrect, correctTap:incorrect ? null : tap,
    reference:exam ? null : referenceCity(q.target),
    contextRivers:exam ? [] : referenceRivers(q.target),
    wrongTap:q.mode === 'map' ? incorrect : null, options:[]
  }, keepZoom);
}

function correction(q, chosen) {
  const right = chosen === q.target;
  return `<div class="feedback ${right ? 'yes' : 'no'}">
    <strong>${right ? tick + ' Corect!' : state.screen==='results'
      ? `Întrebarea ${q.number} · Răspuns corect:` : `<span>${cross}Greșit.</span> Răspuns corect:`}</strong>
    <h2>${q.marker ? `${q.marker}. ` : ''}${q.target.name}</h2>
    ${right ? '' : `<p class="given">Ai ales ${chosen.name}.</p>`}
    <p class="clue">${clue(q.target)}</p>${note(q.target)}</div>`;
}

function question(q) {
  const {target:f, marker} = q;
  if (q.mode === 'map') {
    const noun = ambiguous.has(f.name) ? (f.type === 'city' ? 'orașul ' : 'râul ') : '';
    return `Găsește ${noun}${f.name}`;
  }
  if (!marker) return `Ce ${singular[f.type]} este?`;
  if (f.type === 'area') return `Ce zonă de relief are numărul ${marker}?`;
  return `Ce ${singular[f.type]} indică ${f.type === 'city' ? 'punctul' : 'săgeata'} ${marker}?`;
}

function play() {
  const { questions, answers, index, config } = state.round;
  if (index === questions.length) return results();
  const q = questions[index], f = q.target, chosen = answers[index];
  screen('play', Boolean(chosen));
  const exam = config.count === 20, find = q.mode === 'map';
  const prompt = question(q);
  // Reserve the same map space for the question and its correction.
  $('main').classList.toggle('compact', !exam && f.type === 'area');
  $('main').classList.toggle('naming', !find);
  $('main').classList.toggle('exam', exam);
  $('main').classList.toggle('search', find && !exam);
  $('main').classList.toggle('streams', f.type==='river' && !exam);
  intro.innerHTML = `<div class="row"><b><span class="sr-only">Întrebarea ${q.number} din ${config.count}</span><span aria-hidden="true">${q.number} / ${config.count}</span></b><span>Scor: ${answers.length - mistakes(state.round).length}</span></div>
    <progress aria-label="Răspunsuri date" max="${config.count}" value="${answers.length}"></progress>
    <h1>${prompt}</h1>`;
  if (chosen) {
    $('#step').innerHTML = button('next',(q.number === config.count ? 'Vezi rezultatul' : 'Următoarea')+arrow,'primary');
    panel.innerHTML = correction(q, chosen);
    correctLocation(q, chosen, true);
    $('#announcement').textContent = $('.feedback').innerText;
  } else {
    // Keyboard traversal follows the printed sheet, not the answer sequence.
    const candidates = exam ? questions.toSorted((a,b)=>a.marker-b.marker).map(item=>item.target) : quizFeatures;
    panel.innerHTML = find ? '' :
      `<div class="choices">${q.choices.map(item => `<button data-choice="${item.id}">${item.name}${icon('M9 5L16 12L9 19')}</button>`).join('')}</div>`;
    map({
      layers:exam ? ['river'] : [f.type], short:!exam,
      exam:exam ? questions : [], active:find ? null : f, selected:find ? null : f,
      assist:find && !exam, options:find ? candidates.filter(item => item.type === f.type) : []
    }, exam && index > 0);
    $('#announcement').textContent = `${$('#intro .sr-only').textContent}. ${prompt}`;
  }
}

function results() {
  const reviewing = state.screen === 'results';
  screen('results', reviewing);
  const { answers, config, questions } = state.round, wrong = mistakes(state.round);
  const list = wrong.length ? wrong : questions, item = list[state.review];
  const breakdown = types.map(type=>{
    const group = questions.filter(q=>q.target.type===type);
    const matched = group.filter(q=>answers[q.number-1]===q.target);
    return group.length ? `<span>${names[type]} <b>${matched.length}/${group.length}</b></span>` : '';
  }).join('');
  intro.innerHTML = `<h1>Rezultat: ${config.count - wrong.length} / ${config.count}</h1>
    ${wrong.length ? '' : `<h2>${tick}Toate răspunsurile sunt corecte!</h2>`}
    ${config.topic==='all' ? `<p class="breakdown">${breakdown}</p>` : ''}`;
  const given = answers[item.number-1];
  correctLocation(item, given, reviewing);
  const controls = list.length>1 ? '<div class="row">' + button('previous',arrow+'Înapoi') +
    `<span>${wrong.length ? 'Greșeli' : 'Repere'} · ${state.review+1}/${list.length}</span>` + button('forward','Înainte'+arrow) + '</div>' : '';
  const recap = wrong.length ? correction(item, given) :
    `<div class="feedback"><h2>${item.target.name}</h2><p class="clue">${clue(item.target)}</p>${note(item.target)}</div>`;
  panel.innerHTML = controls + recap + button('new','Test nou, la întâmplare'+arrow,'primary') +
    `<div class="result-links">${button('retry','Repetă testul','link')}${share()}</div>`;
  $('#announcement').textContent = [intro.innerText,$('.feedback')?.innerText].join(' ');
}

function reviewStep(delta) {
  const count = mistakes(state.round).length || state.round.questions.length;
  state.review = (state.review + count + delta) % count;
  results();
}

function fresh(config) {
  start({...config, seed:crypto.getRandomValues(new Uint32Array(1))[0]});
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
    <details><summary>Ajutor</summary>
    <p>În Explorează, atinge un loc ca să-i afli numele. Când vezi orașele, râurile rămân pe hartă ca repere, chiar dacă nu le poți selecta. Unele cursuri locale sunt schematice.</p>
    <p>În Quiz, atinge locul cerut sau alege numele din listă. La examen, punctele indică orașe, săgețile râuri, iar zonele umbrite unități de relief.</p>
    <p>Mărește cu două degete sau cu +. Trage harta sau apasă pe Harta întreagă. Cu tastatura, folosește săgețile și Enter.</p></details>`),
  close:() => dialog.close(), resume:() => dialog.close(),
  sound:() => { state.sound = $('#sound').checked; },
  index:() => openIndex(),
  layers:openLayers,
  explore:() => leave(() => { history.replaceState(null,'',location.pathname); explore(); }),
  quiz:() => leave(() => { history.replaceState(null,'',location.pathname); setup(); }),
  start:() => fresh({ count:state.count, topic:state.count === 20 ? 'all' : state.topic, mode:state.mode }),
  next:() => { state.round = advance(state.round); play(); },
  share:copy, retry:() => start(state.round.config),
  new:() => fresh(state.round.config),
  previous:() => reviewStep(-1),
  forward:() => reviewStep(1)
};

// The next screen can place an answer or replay at the exact same point.
// Catch only a repeat there, before either the SVG gesture or a button starts.
let transitionTap;
function guardTransition(e) {
  if (!transitionTap) return;
  if ((e.type === 'click' && !e.detail) || e.timeStamp - transitionTap.time >= 350 ||
      Math.hypot(e.clientX-transitionTap.x, e.clientY-transitionTap.y) > 16) {
    transitionTap = null;
    return;
  }
  e.preventDefault();
  e.stopPropagation();
}
document.addEventListener('pointerdown', guardTransition, true);
document.addEventListener('click', guardTransition, true);

document.addEventListener('click', e => {
  const control = e.target.closest('button, input');
  if (!control) return;
  if (['start','retry','new','next'].includes(control.id) && e.detail) {
    transitionTap = { x:e.clientX, y:e.clientY, time:e.timeStamp };
  }
  const { layer, select, list, choice, count, mode, topic } = control.dataset;
  if (layer) {
    state.layers = state.layers.includes(layer) ? state.layers.filter(t => t !== layer) : [...state.layers,layer];
    if (state.selected?.type === layer) state.selected = null;
    state.nearby = [];
    control.setAttribute('aria-pressed',state.layers.includes(layer));
    explore(true);
  } else if (select !== undefined) {
    const fromIndex = dialog.open;
    dialog.close();
    state.selected = features[select];
    if (!state.layers.includes(state.selected.type)) state.layers.push(state.selected.type);
    state.nearby = [];
    explore(!fromIndex,true);
  } else if (list) openIndex(list);
  else if (choice !== undefined) submit(features[choice], null, e.detail === 0);
  else if (count || mode || topic) {
    if (count) state.count = Number(count);
    if (mode) state.mode = mode;
    if (topic) state.topic = topic;
    setup();
  } else actions[control.id]?.();
  if (e.detail === 0 && !control.isConnected && choice === undefined) {
    const key = Object.keys(control.dataset)[0];
    const replacement = select !== undefined ? '#map' :
      key ? `[data-${key}="${control.dataset[key]}"]` : `#${control.id}`;
    $(replacement)?.focus();
  }
  if (['start','next','retry','new','quiz','explore','leave'].includes(control.id) ||
      select !== undefined) window.scrollTo(0,0);
});
dialog.addEventListener('close', () => content.replaceChildren());

const shared = parseRound(location.search);
if (shared) start(shared); else explore();
