import test from 'node:test';
import assert from 'node:assert/strict';
import { areas, cities, rivers, quizFeatures } from '../public/atlas.js';
import { nearest, ambiguousArea } from '../public/map.js';
import { contains } from '../public/relief.js';

// Independently transcribed from the supplied numbered sheets, expanded and
// modernized as documented in docs/project/04-requirements.md.
const inventory = {
  '1': `Barcău|Crișul Repede|Crișul Negru|Crișul Alb|Mureș|Bega|Timiș|Cerna|Motru|Jiu|Olt|Cibin|Someș|Someșul Mic|Someșul Mare|Târnava Mică|Târnava Mare|Suceava|Moldova|Bistrița|Trotuș|Siret|Jijia|Prut|Bârlad|Buzău|Călmățui|Prahova|Ialomița|Dâmbovița|Argeș|Teleorman|Vedea|Dunărea|Brațul Chilia|Brațul Sulina|Brațul Sfântu Gheorghe`,
  '2': `Carei|Satu Mare|Sighetu Marmației|Baia Mare|Oradea|Salonta|Vașcău|Zalău|Cluj-Napoca|Dej|Turda|Bistrița|Vatra Dornei|Rădăuți|Darabani|Suceava|Botoșani|Pașcani|Iași|Piatra Neamț|Roman|Bacău|Huși|Vaslui|Onești|Bârlad|Tecuci|Focșani|Galați|Brăila|Făurei|Buzău|Ploiești|Târgoviște|Câmpulung|Pitești|Râmnicu Vâlcea|Târgu Jiu|Craiova|Slatina|Calafat|Caracal|Roșiori de Vede|Turnu Măgurele|Alexandria|Giurgiu|București|Slobozia|Călărași|Cernavodă|Constanța|Tulcea|Sulina|Arad|Sânnicolau Mare|Timișoara|Lugoj|Reșița|Caransebeș|Baziaș|Orșova|Drobeta-Turnu Severin|Brad|Deva|Hunedoara|Petroșani|Alba Iulia|Sibiu|Mediaș|Dumbrăveni|Sighișoara|Odorheiu Secuiesc|Târgu Mureș|Gheorgheni|Miercurea Ciuc|Sfântu Gheorghe|Brașov`,
  '4': `Câmpia Someșului|Dealurile Silvaniei|Câmpia Crișurilor|Dealurile Crișanei|Câmpia Banatului|Dealurile Banatului|Munții Apuseni|Munții Poiana Ruscă|Munții Banatului|Podișul Someșan|Câmpia Transilvaniei|Podișul Târnavelor|Grupa nordică a Carpaților Orientali (Carpații Maramureșului și ai Bucovinei)|Grupa centrală a Carpaților Orientali (Carpații Moldo-Transilvani)|Grupa sudică a Carpaților Orientali (Carpații de Curbură)|Podișul Sucevei|Câmpia Moldovei (Câmpia Jijiei)|Podișul Bârladului|Subcarpații Moldovei|Subcarpații de Curbură|Subcarpații Getici|Grupa Retezat-Godeanu|Grupa Parâng|Grupa Făgăraș|Grupa Bucegi|Podișul Mehedinți|Podișul Getic|Câmpia Olteniei|Sectorul central al Câmpiei Române|Câmpia Bărăganului|Câmpia Buzău-Siret|Delta Dunării|Masivul Dobrogei de Nord|Podișul Dobrogei de Sud`
};

for (const [sheet, items] of [[1,rivers],[2,cities],[4,areas]]) {
  test(`sheet ${sheet}: all ${inventory[sheet].split('|').length} labels exist and have distinct selectable anchors`, () => {
    const names = new Set(items.map(f => f.name));
    assert.equal(names.size, items.length);
    for (const name of inventory[sheet].split('|')) assert.ok(names.has(name), name);
    for (const f of items) assert.equal(nearest(f, items, 3.9)[0], f, f.name);
  });
}

test('quiz inventory is exactly the named features, including Șieu on sheet 2', () => {
  for (const [sheet,type] of [[1,'river'],[2,'city'],[4,'area']]) {
    const expected = inventory[sheet].split('|');
    if (type==='river') expected.push('Șieu');
    assert.deepEqual(quizFeatures.filter(f=>f.type===type).map(f=>f.name).sort(),expected.sort());
  }
});

test('five-pixel radial touch offsets either select the intended relief unit or magnify, never misgrade', () => {
  for (const width of [298,350.5,402.2]) for (const area of areas) {
    const pixel = 1160/width;
    assert.equal(ambiguousArea(area,area,pixel),false);
    for (let i=0;i<8;i++) {
      const angle=i*Math.PI/4;
      const point={x:area.x+5*pixel*Math.sin(angle),y:area.y+5*pixel*Math.cos(angle)};
      const [hit]=nearest(point,areas,pixel);
      if (!ambiguousArea(point,hit,pixel)) assert.equal(hit,area,`${area.name}, ${width}, ${i}`);
    }
  }
});

test('all assigned cities lie on the named course, including tributaries and delta branches', () => {
  const pairs = { Arad:'Mureș', Oradea:'Crișul Repede', București:'Dâmbovița', Slobozia:'Ialomița',
    'Piatra Neamț':'Bistrița', 'Târgu Jiu':'Jiu', Sulina:'Brațul Sulina', 'Cluj-Napoca':'Someșul Mic',
    Sighișoara:'Târnava Mare', Timișoara:'Bega', Lugoj:'Timiș', Onești:'Trotuș', 'Iași':'Bahlui',
    Făurei:'Buzău', 'Miercurea Ciuc':'Olt', 'Sfântu Gheorghe':'Olt', Brăila:'Dunărea', Galați:'Dunărea',
    Mediaș:'Târnava Mare', Dumbrăveni:'Târnava Mare', Petroșani:'Jiu', Călărași:'Dunărea' };
  for (const [name, river] of Object.entries(pairs)) {
    assert.equal(cities.find(f => f.name === name).rivers[0].name, river);
  }
  for (const c of cities) for (const r of c.rivers) {
    assert.ok(r.paths.flat().some(([x,y]) => c.x === x && c.y === y), c.name);
  }
  const delta = rivers.filter(f => f.name.startsWith('Brațul'));
  assert.equal(new Set(delta.map(f => f.paths[0].at(-1).join())).size, 3);
  assert.equal(nearest({x:1050,y:552},delta,4)[0].name, 'Brațul Sfântu Gheorghe');
});

test('no shared interiors, duplicate faces or crossing boundaries', () => {
  const polygons = areas.flatMap(a => a.polygons);
  assert.equal(polygons.length, new Set(polygons).size);
  for (const area of areas) {
    assert.equal(polygons.filter(p => contains(p, area.x, area.y)).length, 1, area.name);
  }
  const edges = polygons.flatMap(p => p.map((a,i) => [a,p[(i+1)%p.length]]));
  const side = ([x,y],[a,b],[u,v]) => Math.sign((a-x)*(v-y)-(b-y)*(u-x));
  for (const [i,[a,b]] of edges.entries()) for (const [c,d] of edges.slice(i+1)) {
    if (side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0) assert.fail(`${a}–${b} crosses ${c}–${d}`);
  }
  for (const [x,y,name] of [[347,311,'Munții Apuseni'], [687,640,'Sectorul central al Câmpiei Române'],
    [800,625,'Câmpia Bărăganului'], [1040,510,'Delta Dunării'], [294,435,'Munții Poiana Ruscă']]) {
    assert.equal(nearest({x,y}, areas, 3)[0].name, name);
  }
});
