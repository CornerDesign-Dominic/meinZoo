import { cashBalance, concessions, stats, sum } from './game.js';
import { gold, rows, woodPanel } from './view-helpers.js';

export function ledgerRows(report) {
  const costs=report.costs??{feed:report.feed};
  const gross=report.tickets+report.donations+sum(report.sales)+(report.support??0);
  return [
    ['Eintritt',gold(report.tickets)],
    ...Object.entries(report.sales).filter(([kind,v])=>concessions[kind]||v).map(([kind,value])=>[concessions[kind]?.label??'Frühere Verkäufe',gold(value)]),
    ['Spenden',gold(report.donations)],
    ...(report.support?[['Gutschriften',gold(report.support)]]:[]),
    ['Einnahmen gesamt',gold(gross)],
    ...Object.entries({personnel:'Personal',feed:'Futter',medical:'Tiermedizin',maintenance:'Instandhaltung',
      cleaning:'Reinigung',facilities:'Anlagenunterhalt',goods:'Wareneinkauf'}).map(([k,label])=>[label,gold(costs[k]??0)]),
    ['Laufende Kosten',gold(sum(costs))],['Einmalausgaben',gold(report.expenses??0)],
    ['Saldo',gold(report.net??gross-sum(costs)-(report.expenses??0))],
  ];
}

export function financesPage(zoo, pending) {
  const projection=stats(zoo);
  const panel=(name,data)=>woodPanel(name,'<dl>'+rows(ledgerRows(data))+'</dl>',{bodyClass:'office-finance-body'});
  return '<article class="office-home finances-page"><h1 class="page-title" tabindex="-1">Finanzen</h1>'+
    (zoo.outstanding?'<p>Offene Betriebskosten werden mit den nächsten Einnahmen verrechnet. '+gold(-cashBalance(zoo))+'</p>':'')+
    pending+woodPanel('Monatsbilanz','<dl>'+rows([
      ['Bisheriger Saldo',gold(zoo.ledger.net)],['Prognose je Zoo-Monat',gold(projection.net)]
    ])+'</dl><details><summary>Was zählt zur Prognose?</summary><p>Die Prognose zeigt den laufenden Betrieb deines Zoos. Einmalausgaben wie der Gehegebau zählen nur zum Saldo. Wartezeiten und Spenden können das Ergebnis verändern.</p></details>')+
    panel('Dieser Monat',zoo.ledger)+(zoo.lastLedger?panel('Vormonat',zoo.lastLedger):'')+'</article>';
}
