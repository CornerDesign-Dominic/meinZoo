import { maxPrice, priceStep, averageService, menuOf, chanceAt, priceOf, waitingParties } from './trading.js';
import { detailIcon } from './detail-icons.js';
import { assortmentBonus, standExtras, concessions, levels, offer, stats } from './game.js';
import { activeStandDesign, standDesigns, standScene } from './pixel-zoo.js';
import { chromeIcon, escapeText } from './zoo-view.js';
import { money, format, gold, rows, woodPanel } from './view-helpers.js';

const decimal=new Intl.NumberFormat('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
const productPrice=value=>money(decimal.format(value),'coin',true);

export function standPage(zoo, stand) {
  const stage=offer(stand.kind,stand.level);
  const sold=stand.sold??0;

  return '<article class="detail-page enclosure-world shop-detail">' +
    '<div class="shop-scene">' + standScene(stand) +
    '<button type="button" class="shop-design-button" data-open="stand-design" data-id="' + stand.id +
    '" aria-label="Design ändern">' + chromeIcon('shop-design') + '</button></div>' +
    '<div class="enclosure-fence-controls"><section class="enclosure-plaque shop-sign">' +
    '<h1 tabindex="-1">'+stage.name+'</h1><p>Stufe '+stand.level+'/'+levels.length+'</p></section>'+
    settings(zoo,stand,stage)+
    '<section class="detail-panel card shop-ledger"><h2>Dieser Zoo-Monat</h2><dl>'+
    rows([['Verkäufe',sold],['Schlange voll',stand.lost??0],['Kein Kaufwunsch',stand.declined??0],
      ['Gruppen am Stand',waitingParties(stand)],['Umsatz',gold(stand.revenue??0)],['Wareneinkauf',gold(stand.goods??0)],
      ['Personal',gold(stand.staffPaid??0)],['Nach Kosten',gold((stand.revenue??0)-(stand.goods??0)-(stand.staffPaid??0))]])+
    '</dl></section></div></article>';
}

function settings(zoo,s,stage){
  const active=menuOf(s);
  function button(setting,value,label,disabled,product='',aria=''){
    return `<button type="button" class="${disabled?'secondary':'primary'}" data-action="stand-setting"
      data-id="${s.id}" data-setting="${setting}" data-product="${product}" data-value="${value}"
      ${aria?'aria-label="'+aria+'"':''} ${disabled?'disabled':''}>${label}</button>`;
  }
  const products=concessions[s.kind].products.map(p=>{
    const on=active.includes(p), price=priceOf(s,p), last=on&&active.length===1;
    return `<div class="shop-product">
      <div><strong>${p.name}</strong>${button('menu',on?0:1,last?'Im Angebot':on?'Entfernen':stage.slots===1?'Wechseln':'Anbieten',last,p.id)}</div>
      <div>Einkauf ${productPrice(p.goods)} <span>${s.units?.[p.id]??0} verkauft</span></div>
      <div>Preis <span class="shop-price">${button('price',priceStep(price,-1),'−',price<=p.goods,p.id,p.name+' günstiger')}${productPrice(price)}${button('price',priceStep(price,1),'+',price>=maxPrice(p),p.id,p.name+' teurer')}</span></div>
      <div>Kaufchance <b>${chanceAt(p,price,on?active.length:1)} %</b></div></div>`;
  }).join('');
  function extra(key,label,start){
    const value=s[key]??start, cost=standExtras[key][value-start];
    return `<div class="shop-extra"><strong>${label} · ${value}/${stage[key]}</strong>
      ${value<stage[key]?button(key,value+1,'Ausbauen '+gold(cost),zoo.cash<cost):''}</div>`;
  }
  return `<section class="detail-panel card shop-ledger"><h2>Sortiment · ${active.length}/${stage.slots}</h2>${active.length>=2?`<p>Sortimentsbonus +${assortmentBonus} Prozentpunkte</p>`:''}${products}</section>
    <section class="detail-panel card shop-ledger"><h2>Ausbau</h2>
      ${extra('places','Plätze inkl. Kasse',1)}${extra('register','Kasse',0)}
      <p>Ø ${format.format(averageService(s)/1000)} s pro Gruppe</p>
      ${standAction(zoo,s.kind,s,stats(zoo).reputation)}</section>`;
}

export function standDesignView(stand) {
  const current = activeStandDesign(stand);
  return '<div class="stand-design-grid">' + Object.entries(standDesigns[stand.kind]).map(([design, { label }]) => {
    const active = current === design;
    return '<button class="secondary stand-design-choice" aria-pressed="' + active + '" data-action="stand-design" data-id="' + stand.id + '" data-design="' + design + '">' +
      standScene({ ...stand, design }) + '<strong>' + escapeText(label) + '</strong>' +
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
  return '<p class="stand-offer"><strong>'+next.name+'</strong> · '+next.slots+(next.slots===1?' Produkt':' Produkte')+' · bis zu '+next.places+(next.places===1?' Platz':' Plätze')+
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
      standScene(stand??{kind,id:0,level:1})+'</span><div>'+status+'<p>'+info.products.map(p=>p.name).join(' · ')+'</p></div></div>'+standAction(zoo,kind,stand,reputation));
  }).join('');
  return '<article class="office-home gastronomy-build-page"><h1 class="page-title" tabindex="-1">Verkaufsstände bauen</h1>'+
    '<div class="detail-sections">'+cards+'</div></article>';
}

