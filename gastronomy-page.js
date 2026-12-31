import { detailIcon } from './detail-icons.js';
import { concessions, levels, offer, stats } from './game.js';
import { activeStandDesign, standDesigns, standScene } from './pixel-zoo.js';
import { chromeIcon, escapeText } from './zoo-view.js';
import { format, gold, rows, woodPanel } from './view-helpers.js';

export function standPage(zoo, stand) {
  const stage=offer(stand.kind,stand.level);
  const sold=stand.sold??0;
  const design = standDesigns[stand.kind][activeStandDesign(stand)];
  const info = concessions[stand.kind];
  return '<article class="detail-page enclosure-world shop-detail">' +
    '<div class="shop-scene">' + standScene(stand) +
    '<button type="button" class="shop-design-button" data-open="stand-design" data-id="' + stand.id +
    '" aria-label="Design ändern">' + chromeIcon('shop-design') + '</button></div>' +
    '<div class="enclosure-fence-controls"><section class="enclosure-plaque shop-sign">' +
    '<h1 tabindex="-1">'+stage.name+'</h1><p>'+escapeText(design.label)+' · Stufe '+stand.level+'/'+levels.length+'</p></section>'+
    '<section class="detail-panel card shop-ledger"><h2>Dieser Zoo-Monat</h2><dl>'+
    rows([['Verkäufe',sold],['Abbrüche',stand.lost??0],['Anstehende Gäste',stand.queue?.length??0],
      ['Max. Verkäufe pro Monat',stage.capacity],['Umsatz',gold(sold*info.price)],['Wareneinkauf',gold(sold*info.goods)],
      ...(stage.staff ? [['Personal pro Monat',gold(stage.staff)]] : []),['Bedienzeit',Math.ceil(stage.service/1000)+' s']])+
    '</dl>'+standAction(zoo,stand.kind,stand,stats(zoo).reputation)+'</section></div></article>';
}

export function standDesignView(stand) {
  const current = activeStandDesign(stand);
  return '<div class="stand-design-grid">' + Object.entries(standDesigns[stand.kind]).map(([design, { label, menu }]) => {
    const active = current === design;
    return '<button class="secondary stand-design-choice" aria-pressed="' + active + '" data-action="stand-design" data-id="' + stand.id + '" data-design="' + design + '">' +
      standScene({ ...stand, design }) + '<strong>' + escapeText(label) + '</strong><small>' + escapeText(menu) + '</small>' +
      '<small>' + (active ? 'Aktiv' : 'Auswählen') + '</small></button>';
  }).join('') + '</div>';
}
function standAction(zoo,kind,stand,reputation) {
  const next=offer(kind,(stand?.level??0)+1);
  if(!next)return '<p>Maximale Ausbaustufe erreicht.</p>';
  const locked=reputation<next.reputation;
  const action=stand?'stand-upgrade':'stand';
  const missing = Math.ceil(Math.round((next.reputation-reputation)*1e6)/1e5)/10;
  const note = locked ?
    '<span title="Ab '+format.format(next.reputation)+' Zoo-Ansehen">'+detailIcon('lock')+' Noch '+format.format(missing)+' Ansehen nötig</span>' :
    zoo.cash<next.cost ? 'Noch '+gold(Math.ceil(next.cost-zoo.cash))+' nötig' : '';
  return '<p class="stand-offer"><strong>'+next.name+'</strong> · Max. '+format.format(next.capacity)+' Verkäufe pro Monat'+
    (next.staff?' · Personal '+gold(next.staff)+' pro Monat':'')+'</p>'+
    '<button type="button" class="primary wide gastronomy-build-action" data-action="'+action+'" data-kind="'+kind+
    '" data-id="'+(stand?.id??0)+'"'+(locked||zoo.cash<next.cost?' disabled':'')+'><span>'+(stand?'Ausbauen':'Bauen')+
    '</span>'+gold(next.cost)+'</button>'+(note?'<p class="gastronomy-build-note">'+note+'</p>':'');
}

export function gastronomyBuildPage(zoo) {
  const {reputation}=stats(zoo);
  const cards=Object.entries(concessions).map(([kind,info])=>{
    const stand=zoo.stands.find(s=>s.kind===kind);
    const status=stand?'<strong>'+offer(kind,stand.level).name+' · Stufe '+stand.level+'/'+levels.length+'</strong>':'';
    return woodPanel(info.label,'<div class="gastronomy-build-summary"><span class="shop-thumb">'+
      standScene(stand??{kind,id:0,level:1})+'</span><div>'+status+'<p>Verkauf '+gold(info.price)+
      '</p><p>Einkauf '+gold(info.goods)+'</p></div></div>'+standAction(zoo,kind,stand,reputation));
  }).join('');
  return '<article class="office-home gastronomy-build-page"><h1 class="page-title" tabindex="-1">Verkaufsstände bauen</h1>'+
    '<div class="detail-sections">'+cards+'</div></article>';
}

