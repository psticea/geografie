import { cities, subjectRivers } from './atlas.js';

// Short landmarks for the answer and review, never for choosing questions.
// The city’s own river(s) come from the atlas, including schematic reaches.
const cityPosition = {
  'Satu Mare':'la nord-est de Carei',
  'Carei':'În nord-vest, la sud-vest de Satu Mare',
  'Sighetu Marmației':'la granița cu Ucraina',
  'Baia Mare':'la sud de Sighetu Marmației',
  'Zalău':'între Satu Mare și Cluj-Napoca',
  'Oradea':'la nord de Salonta',
  'Salonta':'la sud de Oradea',
  'Vașcău':'în Apuseni, la sud-est de Oradea',
  'Dej':'unde se unesc Someșul Mare și Someșul Mic',
  'Cluj-Napoca':'la nord-vest de Turda',
  'Turda':'la sud-est de Cluj-Napoca',
  'Bistrița':'la est de Dej',
  'Vatra Dornei':'în amonte de Piatra Neamț',
  'Târgu Mureș':'în amonte de Alba Iulia',
  'Gheorgheni':'la nord de Miercurea Ciuc',
  'Miercurea Ciuc':'între Gheorgheni și Sfântu Gheorghe',
  'Odorheiu Secuiesc':'în amonte de Sighișoara',
  'Sighișoara':'la est de Dumbrăveni',
  'Dumbrăveni':'între Mediaș și Sighișoara',
  'Mediaș':'la vest de Dumbrăveni',
  'Alba Iulia':'în amonte de Deva',
  'Brad':'la nord de Deva',
  'Arad':'la nord de Timișoara',
  'Sânnicolau Mare':'la vest de Arad',
  'Timișoara':'la sud de Arad',
  'Lugoj':'la est de Timișoara',
  'Deva':'la nord de Hunedoara',
  'Hunedoara':'la sud de Deva',
  'Sibiu':'la vest de cotul Oltului spre sud',
  'Brașov':'la sud-vest de Sfântu Gheorghe',
  'Sfântu Gheorghe':'la nord-est de Brașov',
  'Petroșani':'la nord de Târgu Jiu',
  'Caransebeș':'în amonte de Lugoj',
  'Reșița':'la vest de Caransebeș',
  'Baziaș':'unde fluviul intră în România',
  'Orșova':'la vest de Drobeta-Turnu Severin',
  'Drobeta-Turnu Severin':'în aval de Orșova',
  'Târgu Jiu':'între Petroșani și Craiova',
  'Râmnicu Vâlcea':'în amonte de Slatina',
  'Câmpulung':'la nord de Pitești',
  'Pitești':'la vest de Târgoviște',
  'Slatina':'la nord de Caracal',
  'Craiova':'la vest de Slatina',
  'Calafat':'la sud-vest de Craiova',
  'Caracal':'la vest de Olt, la sud de Slatina',
  'Roșiori de Vede':'în amonte de Alexandria',
  'Alexandria':'la sud-est de Roșiori de Vede',
  'Turnu Măgurele':'lângă vărsarea Oltului',
  'Giurgiu':'la sud de București',
  'București':'la sud de Ploiești',
  'Târgoviște':'la vest de Ploiești',
  'Ploiești':'la nord de București',
  'Buzău':'la vest de Făurei',
  'Făurei':'la est de orașul Buzău',
  'Slobozia':'la nord de Călărași',
  'Călărași':'la vest de Cernavodă',
  'Cernavodă':'la vest de Constanța',
  'Constanța':'Pe litoralul Mării Negre, la est de Cernavodă',
  'Sulina':'la Marea Neagră',
  'Tulcea':'la intrarea în deltă',
  'Brăila':'la sud de Galați',
  'Galați':'între gurile Siretului și Prutului',
  'Tecuci':'la nord-vest de Galați',
  'Focșani':'la vest de Siret',
  'Bârlad':'între Vaslui și Tecuci',
  'Onești':'la sud de Bacău',
  'Bacău':'lângă confluența cu Siretul',
  'Vaslui':'la vest de Huși',
  'Huși':'În est, între Vaslui și Prut',
  'Iași':'la vest de Prut',
  'Roman':'lângă confluența cu Siretul',
  'Piatra Neamț':'în amonte de Bacău',
  'Pașcani':'la nord de Roman',
  'Suceava':'la sud-est de Rădăuți',
  'Rădăuți':'În Bucovina, la nord-vest de Suceava',
  'Botoșani':'la est de Suceava',
  'Darabani':'În nordul țării, aproape de Prut'
};

const rivers = {
  'Someș':'De la Dej, trece prin Satu Mare spre vest.',
  'Someșul Mare':'Ajunge la Dej dinspre est.',
  'Someșul Mic':'Trece prin Cluj-Napoca și urcă pe hartă spre Dej.',
  'Șieu':'Se varsă în Someșul Mare, la vest de Bistrița.',
  'Barcău':'Curge spre vest, la nord de Crișul Repede.',
  'Crișul Repede':'Trece prin Oradea. E cel mai nordic dintre cele trei Crișuri.',
  'Crișul Negru':'E între Crișul Repede și Crișul Alb.',
  'Crișul Alb':'Trece prin Brad, la sud de celelalte două Crișuri.',
  'Mureș':'Leagă Târgu Mureș, Alba Iulia, Deva și Arad.',
  'Târnava Mică':'Este la nord de Târnava Mare.',
  'Târnava Mare':'Trece prin Sighișoara și Mediaș, la sud de Târnava Mică.',
  'Bega':'Trece prin Timișoara, la nord de Timiș.',
  'Timiș':'Trece prin Caransebeș și Lugoj, nu prin Timișoara.',
  'Cerna':'Se varsă în Dunăre la Orșova.',
  'Motru':'Vine dinspre vest și se varsă în Jiu.',
  'Jiu':'Coboară de la Târgu Jiu spre Craiova, la vest de Olt.',
  'Olt':'Cotește spre sud lângă Sibiu și trece prin Slatina.',
  'Cibin':'Trece prin Sibiu și se varsă în Olt.',
  'Vedea':'Trece prin Alexandria, între Olt și Argeș.',
  'Teleorman':'Se varsă în Vedea în aval de Alexandria.',
  'Argeș':'Trece prin Pitești și primește Dâmbovița.',
  'Dâmbovița':'Traversează Bucureștiul, apoi se varsă în Argeș.',
  'Ialomița':'Trece prin Târgoviște și Slobozia spre Dunăre.',
  'Prahova':'Curge pe lângă Bucegi și se varsă în Ialomița.',
  'Călmățui':'Străbate câmpia dintre Buzău și Ialomița spre Dunăre.',
  'Buzău':'Cotește spre nord-est și se varsă în Siret.',
  'Siret':'Curge la vest de Prut și ajunge în Dunăre lângă Galați.',
  'Suceava':'Trece prin orașul Suceava și ajunge în Siret.',
  'Moldova':'Se varsă în Siret lângă Roman.',
  'Bistrița':'Leagă Vatra Dornei, Piatra Neamț și Bacău.',
  'Trotuș':'Trece prin Onești înainte să ajungă în Siret.',
  'Bârlad':'Trece prin Vaslui și Tecuci, la est de Siret.',
  'Prut':'Urmărește granița de est până la Dunăre.',
  'Jijia':'Primește Bahluiul și se varsă în Prut.',
  'Dunărea':'De la Baziaș urmează granița de sud, apoi cotește spre deltă.',
  'Brațul Chilia':'Este brațul nordic al Dunării, la granița cu Ucraina.',
  'Brațul Sulina':'Este brațul din mijloc, între Chilia și Sfântu Gheorghe.',
  'Brațul Sfântu Gheorghe':'Este cel mai sudic dintre cele trei brațe ale Dunării.'
};

const relief = {
  'Câmpia Someșului':'În nord-vest, în jurul orașului Satu Mare.',
  'Câmpia Crișurilor':'La vest de Apuseni, între Someș și Mureș.',
  'Câmpia Banatului':'La sud de Mureș, lângă Timișoara.',
  'Dealurile Silvaniei':'Între Someș și Barcău, în nord-vest.',
  'Dealurile Crișanei':'Între Câmpia Crișurilor și Apuseni.',
  'Dealurile Banatului':'Înconjoară spre vest Munții Poiana Ruscă.',
  'Munții Apuseni':'La nord de Mureș, între Oradea și Cluj-Napoca.',
  'Munții Banatului':'Între Reșița și Dunăre, la vest de Cerna.',
  'Munții Poiana Ruscă':'La sud de Mureș, între Lugoj și Hunedoara.',
  'Podișul Someșan':'La nord de Cluj-Napoca, de o parte și de alta a Someșului.',
  'Câmpia Transilvaniei':'Între Someș, la nord, și Mureș, la sud.',
  'Podișul Târnavelor':'Între Mureș și Olt, străbătut de cele două Târnave.',
  'Grupa nordică a Carpaților Orientali':'În nord, între Maramureș și Bucovina.',
  'Grupa centrală a Carpaților Orientali':'Aici izvorăsc Mureșul și Oltul.',
  'Grupa sudică a Carpaților Orientali':'La cotul Carpaților, la est de Brașov.',
  'Grupa Retezat-Godeanu':'La vest de Jiu, spre valea Cernei.',
  'Grupa Parâng':'Între văile Jiului și Oltului.',
  'Grupa Făgăraș':'La est de valea Oltului și la vest de Bucegi.',
  'Grupa Bucegi':'La sud de Brașov, spre valea Prahovei.',
  'Podișul Sucevei':'În nord-est, lângă orașul Suceava.',
  'Câmpia Moldovei':'Între Siret și Prut, de-a lungul Jijiei.',
  'Podișul Bârladului':'La sud de Iași, între Siret și Prut.',
  'Subcarpații Moldovei':'La vest de Siret, între Moldova și Trotuș.',
  'Subcarpații de Curbură':'Urmăresc cotul Carpaților între Trotuș și Dâmbovița.',
  'Subcarpații Getici':'La sud de Carpații Meridionali, lângă Târgu Jiu.',
  'Podișul Mehedinți':'La nord de Drobeta-Turnu Severin, spre Motru.',
  'Podișul Getic':'Între Subcarpații Getici și Câmpia Română.',
  'Câmpia Olteniei':'La vest de Olt, între Craiova și Dunăre.',
  'Sectorul central al Câmpiei Române':'La est de Olt, în jurul Bucureștiului.',
  'Câmpia Bărăganului':'La est de București, de-a lungul Ialomiței.',
  'Câmpia Buzău-Siret':'La nord de Bărăgan, spre Brăila și Galați.',
  'Masivul Dobrogei de Nord':'La sud de Tulcea, între Dunăre și mare.',
  'Podișul Dobrogei de Sud':'La sud de Cernavodă, între Dunăre și mare.',
  'Delta Dunării':'La est de Tulcea, unde Dunărea se desparte în brațe.'
};

export function clue(feature) {
  if (feature.type === 'river') return rivers[feature.name];
  if (feature.type === 'area') return relief[feature.name.split(' (')[0]];
  const water = feature.rivers.map(r => r.name === 'Dunărea' ? 'Dunăre' : r.name).join(' și pe ');
  return `${water ? `Pe ${water}, ` : ''}${cityPosition[feature.name]}.`;
}

// Match the mapped relationship, not a name mentioned in contrast (e.g.
// Timișoara on the Bega, not the Timiș) or the name of another stream.
const riverTowns = {
  'Someș':'Dej', 'Someșul Mare':'Dej', 'Someșul Mic':'Cluj-Napoca',
  'Șieu':'Bistrița', 'Crișul Repede':'Oradea', 'Crișul Alb':'Brad',
  'Mureș':'Târgu Mureș', 'Târnava Mare':'Sighișoara', 'Bega':'Timișoara',
  'Timiș':'Lugoj', 'Cerna':'Orșova', 'Jiu':'Craiova', 'Olt':'Slatina',
  'Cibin':'Sibiu', 'Vedea':'Alexandria', 'Teleorman':'Alexandria',
  'Argeș':'Pitești', 'Dâmbovița':'București', 'Ialomița':'Slobozia',
  'Siret':'Galați', 'Suceava':'Suceava', 'Moldova':'Roman',
  'Bistrița':'Piatra Neamț', 'Trotuș':'Onești', 'Bârlad':'Tecuci', 'Dunărea':'Baziaș'
};

export function referenceCity(feature) {
  if (feature.type==='river') return cities.find(city=>city.name===riverTowns[feature.name]);
  const text = feature.type==='city' ? cityPosition[feature.name] : clue(feature);
  return cities.find(city=>city!==feature && text.includes(city.name));
}

// Inflected names in the text are not reliable lookup keys. Use only the
// courses needed to read the clue, not every river near the polygon.
const reliefWater = {
  'Câmpia Crișurilor':['Someș','Mureș'],
  'Câmpia Banatului':['Mureș'],
  'Dealurile Silvaniei':['Someș','Barcău'],
  'Munții Apuseni':['Mureș'],
  'Munții Banatului':['Dunărea','Cerna'],
  'Munții Poiana Ruscă':['Mureș'],
  'Podișul Someșan':['Someș'],
  'Câmpia Transilvaniei':['Someș','Mureș'],
  'Podișul Târnavelor':['Mureș','Olt','Târnava Mică','Târnava Mare'],
  'Grupa centrală a Carpaților Orientali':['Mureș','Olt'],
  'Grupa Retezat-Godeanu':['Jiu','Cerna'],
  'Grupa Parâng':['Jiu','Olt'],
  'Grupa Făgăraș':['Olt'],
  'Grupa Bucegi':['Prahova'],
  'Câmpia Moldovei':['Siret','Prut','Jijia'],
  'Podișul Bârladului':['Siret','Prut'],
  'Subcarpații Moldovei':['Siret','Moldova','Trotuș'],
  'Subcarpații de Curbură':['Trotuș','Dâmbovița'],
  'Podișul Mehedinți':['Motru'],
  'Câmpia Olteniei':['Olt','Dunărea'],
  'Sectorul central al Câmpiei Române':['Olt'],
  'Câmpia Bărăganului':['Ialomița'],
  'Masivul Dobrogei de Nord':['Dunărea'],
  'Podișul Dobrogei de Sud':['Dunărea'],
  'Delta Dunării':['Dunărea','Brațul Chilia','Brațul Sulina','Brațul Sfântu Gheorghe']
};

export function referenceRivers(feature) {
  if (feature.type!=='area') return [];
  const names = reliefWater[feature.name.split(' (')[0]] ?? [];
  return names.map(name=>subjectRivers.find(r=>r.name===name));
}
