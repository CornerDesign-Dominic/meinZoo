import { isInHolding } from './game.js';
import { managementPages } from './routes.js';
import { entranceScene } from './pixel-zoo.js';
import { chromeIcon } from './zoo-view.js';
import { format } from './view-helpers.js';

export function officePage(zoo) {
  const waiting = zoo.animals.filter(isInHolding).length;
  const sections = [
    ['Verwaltung', Object.entries(managementPages).map(([slug, { title, officeMotif, description }]) =>
      ['zoo-management-' + slug, officeMotif, title, description])],
    ['Tiere', [
      ['market', 'animal-market', 'Tiere kaufen', 'Mit Tiermünzen kaufen. Neue Tiere kommen zuerst ins Lager.'],
      ['nursery', 'office-nursery', 'Aufzuchtstation', zoo.nurseryPlaces ? zoo.animals.filter(a => a.nursery).length + ' von ' + zoo.nurseryPlaces + ' Plätzen belegt.' : 'Station mit erstem Platz bauen.'],
      ['holding', 'animal-holding', 'Übergangslager', waiting === 1 ? '1 Tier wartet auf ein Gehege.' :
        waiting ? format.format(waiting) + ' Tiere warten auf ein Gehege.' : 'Hier siehst du Tiere ohne Gehege.'],
      ['research-station', 'forschung', 'Forschungsstation', 'Gene analysieren und Zuchtchancen verbessern.'],
    ]],
    ['Bauarbeiten', [
      ['build', 'build-enclosure', 'Gehege bauen', 'Ein Tier aus dem Übergangslager auswählen.'],
      ['zoo-layout', 'zoo-layout', 'Zoo-Aufbau', 'Gehegereihenfolge festlegen'],
      ['zoo-gastronomy-build', 'office-stand-build', 'Gastronomie bauen', 'Essensstände, Getränkestände und Souvenirshops bauen.'],
    ]],
    ['Betrieb', [
      ['finances', 'office-finances', 'Finanzen', 'Monatsbilanz, Einnahmen und laufende Kosten ansehen.'],
      ['diary', 'diary', 'Zoo-Tagebuch', 'Geburten, Todesfälle und automatische Auswilderungen.'],
    ]],
    ['Wissen und Einstellungen', [
      ['account', 'office-animals', 'Spielerkonto', 'Gastzoo verknüpfen oder anmelden.'],
      ['faq', 'office-faq', 'FAQ', 'Häufige Fragen zu Zucht, Aufzucht und deinem Zoo.'],
      ['settings', 'settings', 'Einstellungen', 'Nach Updates suchen.'],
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
        '</span><span><strong>' + label + '</strong><small>' + description +
        '</small></span><span class="office-chevron" aria-hidden="true">›</span></button>'
      ).join('') + '</div></section>'
    ).join('') + '</div></div>';
}
