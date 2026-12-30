import { speciesImage } from './species-images.js';
import { DAY, MONTH, breedingBookPage, climates, enclosurePlans, genetics, growth,
  releaseCost, releaseTokens, researchProjects, species } from './game.js';
import { wildlife } from './wildlife.js';
import { findSpecies } from './species-catalog.js';
import { chromeIcon, escapeText, lifePhaseIcons, sexIcon } from './zoo-view.js';
import { decimalAge, format, formatBodyLength, gold, money, rows, woodPanel } from './view-helpers.js';

const wikiTabs = {
  care: { label: 'Zoo', icon: 'zoo', render: wikiCare },
  origin: { label: 'Wildnis', icon: 'shop-area', render: wikiOrigin },
};
export const wikiTabKeys = Object.keys(wikiTabs);


export function wikiResults(wikiState) {
  const matches = findSpecies(wikiState.query);
  const entries = matches.map(([kind, info]) =>
    '<button type="button" class="wiki-entry" data-wiki-kind="' + kind + '">' +
    '<img class="wiki-species-art" decoding="async" data-thumbnail="' + speciesImage(kind, "pose-0") + '" alt="" width="66" height="48">' +
    '<span><strong>' + info.name + '</strong><small>' + climates[info.climate].label +
    ' · bis zu ' + enclosurePlans[kind].max + ' Plätze</small></span>' + chromeIcon('map-chevron') + '</button>'
  ).join('');
  return entries || '<p class="empty" role="status">Keine passende Tierart gefunden.</p>';
}

function wikiBadge(iconName, text) {
  return '<span class="wiki-badge">' + chromeIcon(iconName) + '<span>' + escapeText(text) + '</span></span>';
}

function wikiGameDuration(ms) {
  const monthsPerYear = DAY / MONTH;
  const totalMonths = Math.round(ms / MONTH);
  const years = Math.floor(totalMonths / monthsPerYear);
  const months = totalMonths % monthsPerYear;
  const parts = [];
  if (years) parts.push(years + (years === 1 ? ' Jahr' : ' Jahre'));
  if (months || !years) parts.push(months + (months === 1 ? ' Monat' : ' Monate'));
  return parts.join(' ');
}

function wikiAgeChart(kind) {
  const info = species[kind];
  const { senior: [firstSenior, lastSenior], mortality: maxLifespan } = genetics[kind];
  const [firstAdult, lastAdult] = Object.values(info.adult).sort((a, b) => a - b);
  const phases = [
    ['Jungtier', 0, lastAdult],
    ['Erwachsen', firstAdult, lastSenior],
    ['Senior', firstSenior, maxLifespan],
  ];
  return '<dl class="wiki-age-chart">' + rows(phases.map(([label, start, end]) =>
    [label, '<span class="wiki-age-track" aria-hidden="true"><span class="wiki-age-bar wiki-age-' +
      lifePhaseIcons[label] + '" style="--age-start:' + start / maxLifespan * 100 +
      '%;--age-width:' + (end - start) / maxLifespan * 100 + '%"></span></span>' +
      '<span>' + decimalAge.format(start) + '–' + decimalAge.format(end) + (label === 'Senior' ? '+' : '') + '</span>'])) + '</dl>' +
    '<p>Senior ab ' + firstSenior + (firstSenior === lastSenior ? '' : '–' + lastSenior) + ' Jahren. Ab ' + maxLifespan + ' Jahren steigt das Sterberisiko. Es gibt kein festes Höchstalter.</p>';
}

function growthPanel(kind, zoo) {
  const {means, tail} = growth[kind];
  const records = breedingBookPage(zoo,kind);
  const longest = Math.max(records.normal.length, records.albino.length);
  return woodPanel('Größe und Ansehen', '<dl>' + rows([
    ['Basisansehen', species[kind].appeal],
    ['Neutrale Länge', formatBodyLength((means[0]+means[1])/2)],
    ['Seltene Größen ab', formatBodyLength(tail)],
    ['Dein Längenrekord', longest ? formatBodyLength(longest) : 'Noch keiner'],
  ]) + '</dl><p>Die Endgröße steht erst beim Erwachsenwerden fest. Größere Tiere sind möglich. Der Größenbonus endet bei +15 %.</p>');
}

function wikiCare(kind, zoo) {
  const info = species[kind];
  const plan = enclosurePlans[kind];
  const { attempts, gestation, birthInterval, litter } = info.reproduction;
  const range = ([min, max]) => min === max ? String(min) : min + '–' + max;
  const group = [['m', 'Männchen'], ['w', 'Weibchen']].map(([sex, label]) =>
    '<span>' + info.adultGroup[sex][1] + ' ' + sexIcon(sex) +
    '<span class="sr-only"> ' + label + '</span></span>').join(' ');
  return '<div class="wiki-facts">' +
    woodPanel('Gehege &amp; Gruppe', '<dl>' + rows([
      ['Klima', wikiBadge('climate-' + info.climate, climates[info.climate].label)],
      ['Gehegefläche', format.format(plan.area) + ' m²'],
      ['Gehegeplätze', range([plan.min, plan.max])],
      ['Max. ausgewachsen', '<span class="wiki-group-counts">' + group + '</span>'],
    ]) + '</dl><p>Jungtiere belegen nur einen Platz. Senioren zählen zur Grenze ihres Geschlechts.</p>') +
    woodPanel('Alter', wikiAgeChart(kind)) + growthPanel(kind, zoo) +
    woodPanel('Tiermünzen','<dl>'+rows([['Kauf je Tier',money(info.price,'token')],
      ...['Jungtier','Erwachsen','Senior'].map(stage=>['Nachzucht · '+stage,money(releaseTokens(kind,stage),'token')])])+
      '</dl><p>Nur eigene Nachzucht bringt beim Auswildern Tiermünzen.</p>') +
    woodPanel('Kosten in Zoogeld','<dl>'+rows([['Gehegebau',gold(plan.basePrice)],
      ...['Jungtier','Erwachsen','Senior'].map(stage=>['Auswilderung · '+stage,gold(releaseCost(kind,stage))])])+'</dl>') +
    woodPanel('Aufzucht', '<dl>' + rows([
      ['Basis-Zuchtchance',info.reproduction.base+'–'+(info.reproduction.base+info.reproduction.maxBonus)+' %'],
      ['Genanalyse',gold(genetics[kind].analysis)],
      ['Erste Forschung',gold(researchProjects[kind].cost)],
      ['Tragzeit', wikiGameDuration(gestation)],
      ['Zuchtpause nach der Geburt', wikiGameDuration(birthInterval - gestation)],
      ['Jungtiere pro Wurf', range(litter)],
      ['Zuchtrunden pro Monat', attempts + ' je Männchen'],
    ]) + '</dl><p>Jungtiere und Senioren können keinen Nachwuchs zeugen. Weibchen können nur als Erwachsene trächtig werden.</p>') + '</div>';
}

function wikiOrigin(kind) {
  const info = wildlife[kind];
  const { label, statusIcon, trend, population, threats, zooBreeding, invasive } = info.conservation;
  return '<div class="wiki-facts">' +
    woodPanel('Tierdaten', '<dl class="wiki-wildlife">' + rows([
      ['Körperlänge', info.length], ['Gewicht', info.weight], ['Alter im Freiland', info.lifespan],
      ['Nahrung', info.diet], ['Herkunft', info.range], ['Lebensraum', info.habitat], ['Aktivitätszeit', info.activity],
    ]) + '</dl>') +
    woodPanel('Fortpflanzung', '<dl class="wiki-wildlife">' + rows([
      ['Paarung', info.mating], ['Geschlechtsreife', info.maturity], ['Tragzeit', info.gestation], ['Wurfgröße', info.litter],
    ]) + '</dl>') +
    woodPanel('Familie', '<dl class="wiki-wildlife">' + rows([
      ['Lebensweise', info.social], ['Aufbau', info.group], ['Verhalten', info.behavior],
    ]) + '</dl>') +
    woodPanel('Artenschutz', '<dl class="wiki-wildlife">' + rows([
      ['Schutzstatus', wikiBadge(statusIcon, label)],
      ['Wildbestand', population ?? 'Keine weltweite Schätzung'],
      ['Bestandstrend', trend], ['Bedroht durch', threats], ['Zucht in Zoos', zooBreeding],
      ...(invasive ? [['Invasiv', wikiBadge('status-invasive', invasive)]] : []),
    ]) + '</dl>') + '</div>';
}

export function wikiPage(wikiState, zoo) {
  if (wikiState.kind) {
    const { kind, tab } = wikiState;
    return '<div class="wiki-world"><div class="wiki-species-heading">' +
      '<div class="wiki-portrait"><img src="' + speciesImage(kind, "m-adult") + '" alt="" width="192" height="192"></div>' +
      '<div><h1 id="wiki-title" tabindex="-1">' + species[kind].name + '</h1><i>' + species[kind].latin + '</i></div></div>' +
      '<div class="wiki-tabs" role="tablist" aria-label="Tierdetails">' + Object.entries(wikiTabs).map(([key, { label, icon }]) =>
        '<button type="button" role="tab" id="wiki-tab-' + key + '" aria-controls="wiki-panel" aria-selected="' + (tab === key) +
        '" tabindex="' + (tab === key ? 0 : -1) + '" data-wiki-tab="' + key + '">' +
        chromeIcon(icon) + '<span>' + label + '</span></button>'
      ).join('') + '</div><div id="wiki-panel" role="tabpanel" tabindex="0" aria-labelledby="wiki-tab-' + tab +
      '">' + wikiTabs[tab].render(kind, zoo) + '</div></div>';
  }

  return '<div class="wiki-world"><div class="directory-heading wiki-heading">' + chromeIcon('wiki') +
    '<h1 tabindex="-1">Tier-Wiki</h1></div><div class="wiki-filters" role="search" aria-label="Tierarten finden">' +
    '<label class="wood-search"><span class="wood-search-icon" aria-hidden="true"></span><span class="sr-only">Tiername</span>' +
    '<input type="search" id="wiki-search" placeholder="Tierart suchen" autocomplete="off" value="' +
    escapeText(wikiState.query) + '"></label></div><div id="wiki-results" class="wiki-list">' + wikiResults(wikiState) + '</div></div>';
}

export function setWikiTab(app, wikiState, zoo, tab) {
  wikiState.tab = tab;
  for (const button of app.querySelectorAll('[data-wiki-tab]')) {
    const selected = button.dataset.wikiTab === tab;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
    if (selected) button.focus({ preventScroll: true });
  }
  const panel = app.querySelector('#wiki-panel');
  panel.setAttribute('aria-labelledby', 'wiki-tab-' + tab);
  panel.innerHTML = wikiTabs[tab].render(wikiState.kind, zoo);
}
