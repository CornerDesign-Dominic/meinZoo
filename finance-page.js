import { cashBalance, concessions, stats, sum } from './game.js';
import { gold, rows, woodPanel } from './view-helpers.js';

export function ledgerRows(report) {
  const costs=report.costs??{feed:report.feed};
  const gross=report.tickets+report.donations+sum(report.sales)+(report.support??0);
  return [
    ['Eintritt',gold(report.tickets)],
    ...Object.entries(report.sales).map(([kind,value])=>[concessions[kind].label,gold(value)]),
    ['Spenden',gold(report.donations)],
    ...(report.support?[['Gutschriften',gold(report.support)]]:[]),
    ['Einnahmen gesamt',gold(gross)],
    ...Object.entries({personnel:'Personal',feed:'Futter',medical:'Tiermedizin',maintenance:'Instandhaltung',
      cleaning:'Reinigung',facilities:'Anlagenunterhalt',goods:'Wareneinsatz'}).map(([k,label])=>[label,gold(costs[k]??0)]),
    ['Laufende Kosten',gold(sum(costs))],['Einmalausgaben',gold(report.expenses??0)],
    ['Saldo',gold(report.net??gross-sum(costs))],
  ];
}

export function financesPage(zoo, pending) {
  const projection=stats(zoo);
  const panel=(name,data)=>woodPanel(name,'<dl>'+rows(ledgerRows(data))+'</dl>',{bodyClass:'office-finance-body'});
  return '<article class="office-home"><h1 class="page-title" tabindex="-1">Finanzen</h1>'+
    (zoo.outstanding?'<p>Offene Betriebskosten werden mit den nächsten Einnahmen verrechnet. '+gold(-cashBalance(zoo))+'</p>':'')+
    pending+panel('Dieser Monat · bisher',zoo.ledger)+(zoo.lastLedger?panel('Vormonat',zoo.lastLedger):'')+
    woodPanel('Prognose pro Zoo-Monat','<p>Bei gleichem Bestand und ohne Einmalausgaben etwa '+gold(projection.net)+'. Wartezeiten und Spenden können den Saldo verändern.</p>')+'</article>';
}
