import { detailIcon } from './detail-icons.js';
import { isInHolding, traitStatus } from './game.js';
import { managementPages } from './routes.js';
import { entranceScene } from './pixel-zoo.js';
import { chromeIcon } from './zoo-view.js';
import { format } from './view-helpers.js';

export function officePage(zoo) {
  const waiting = zoo.animals.filter(isInHolding).length;
  const unknown = zoo.animals.filter(a => traitStatus(a) === 'unknown').length;
  const counts = { pens: zoo.pens.length, animals: zoo.animals.length, stands: zoo.stands.length };
  const sections = [
    ['Verwaltung', Object.entries(managementPages).map(([slug, { title, officeMotif, view }]) =>
      ['zoo-management-' + slug, officeMotif, title, String(counts[view])])],
    ['Tiere', [
      ['market', 'animal-market', 'Tiermarkt'],
      ['nursery', 'office-nursery', 'Aufzuchtstation', zoo.nurseryPlaces ?
        zoo.animals.filter(a => a.nursery).length + ' / ' + zoo.nurseryPlaces + ' belegt' : 'Station bauen'],
      ['holding', 'animal-holding', 'Übergangslager', waiting === 1 ? '1 Tier wartet' :
        waiting ? format.format(waiting) + ' Tiere warten' : 'Leer'],
      ['genlabor', 'forschung', 'Genlabor', !zoo.research.unlocked ? detailIcon('lock') + ' Freischalten' :
        unknown ? unknown + (unknown === 1 ? ' Analyse möglich' : ' Analysen möglich') : 'Alle Befunde bekannt'],
    ]],
    ['Bauen', [
      ['build', 'build-enclosure', 'Gehege bauen'],
      ['zoo-layout', 'zoo-layout', 'Zoo gestalten'],
      ['zoo-gastronomy-build', 'office-stand-build', 'Verkaufsstände bauen'],
    ]],
    ['Betrieb', [
      ['finances', 'office-finances', 'Finanzen'],
      ['diary', 'diary', 'Zoo-Tagebuch'],
    ]],
    ['Mehr', [
      ['account', 'office-animals', 'Spielerkonto'],
      ['faq', 'office-faq', 'Hilfe'],
      ['settings', 'settings', 'Einstellungen'],
    ]],
  ];
  return '<div class="shop-scene">' + entranceScene(zoo.entranceDesign) +
    '<button type="button" class="shop-design-button" data-open="entrance-design" aria-label="Kassendesign ändern">' +
    chromeIcon('shop-design') + '</button></div>' +
    '<div class="office-home office-overview"><h1 class="page-title" tabindex="-1">Büro</h1><div class="office-sections">' +
    sections.map(([heading, actions]) =>
      '<section class="office-section"><h2>' + heading + '</h2><div class="office-actions">' +
      actions.map(([key, symbol, label, description]) =>
        '<button class="office-action" data-open="' + key + '"><span class="office-icon">' +
        chromeIcon(symbol) +
        '</span><span><strong>' + label + '</strong>' + (description ? '<small>' + description + '</small>' : '') + '</span><span class="office-chevron" aria-hidden="true">›</span></button>'
      ).join('') + '</div></section>'
    ).join('') + '</div></div>';
}
