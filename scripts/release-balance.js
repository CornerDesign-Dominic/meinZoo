// Planwerte aus Notion, Release 1. Keine Registrierung im Spielkatalog.
// Name, Kauf, Weibchen, Wurf min/max, Tragzeit, Zyklus in Monaten, TM und ZG
// erwachsen, Kauf-Fruchtbarkeit min/max, V3 unten, V5 fest, V3 oben.
import { attemptCount, pregnancyRate, releaseByStage } from '../game.js';
const plans=[
  ["Alpensteinbock",24,2,1,1,170,12,10,200,30,60,25,27,33],
  ["Dachs",32,2,1,2,180,12,12,300,30,60,12,14,18],
  ["Wombat",40,2,1,1,30,8,20,400,30,60,12,14,20],
  ["Biber",80,1,1,2,105,12,30,600,25,55,12,14,20],
  ["Rothirsch",100,2,1,1,235,12,36,700,25,55,13,15,21],
  ["Wolf",120,1,2,3,63,12,40,800,20,50,8,8,14],
  ["Eurasischer Luchs",180,1,1,2,70,14,54,1000,15,45,7,11,13],
  ["Braunbär",270,2,2,3,210,30,80,1400,10,40,5,7,11],
  ["Koala",500,1,1,1,35,18,180,2200,10,35,5,10,10],
  ["Amur-Tiger",700,1,2,3,110,24,220,2800,10,30,4,5,9]
];
const days=30, zoos=10000;
const round=n=>Math.round(n*100)/100;
function simulate(quality,column) {
  let seed=199;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const daily=new Uint16Array(days*zoos);
  const rows=[];
  for(const plan of plans){
    const [name,price,females,low,high,gestation,interval,reward,fee,min,max]=plan;
    const chance=plan[column]/100;
    let born=0;
    const breeder=()=>({genes:{fertility:quality??min+Math.floor(random()*(max-min+1))}});
    for(let i=0;i<zoos;i++){
      const male=breeder();
      const mothers=Array.from({length:females},()=>({ready:0,rate:pregnancyRate(chance,breeder())}));
      // Ein Männchen pro Art. Gleichwertige Partner zufällig anordnen.
      // Bei zwei Versuchen und nur einem freien Weibchen ist ein zweiter
      // Versuch nach einem Fehlschlag möglich. Fälligkeit vor Tagesgrenze.
      for(let month=1;month<=days*12;month++){
        const day=Math.floor(month/12+gestation/365);
        if(day>=days)break;
        const tries=attemptCount(male,random());
        if(!tries)continue;
        let a=mothers[0],b=mothers[1];
        if(b && (a.ready>month || (b.ready<=month && random()<.5))) [a,b]=[b,a];
        if(a.ready>month)continue;
        for(let ticket=0;ticket<tries;ticket++){
          const mother=ticket && b && b.ready<=month?b:a;
          if(mother.ready>month || random()>=mother.rate)continue;
          mother.ready=month+interval;
          const count=low+Math.floor(random()*(high-low+1));
          daily[i*days+day]+=count;
          born+=count;
        }
      }
    }
    const n=born/daily.length, young=Math.floor(reward*releaseByStage.Jungtier.percent/100);
    const tm=n*(.7*young+.3*reward);
    rows.push({name,births:n,immediate:n*young,tm,fees:n*fee*.65,youngFees:n*fee/2,days:price*(1+females)/tm});
  }
  const total=k=>round(rows.reduce((s,x)=>s+x[k],0));
  const over20=round(100*daily.filter(n=>n>20).length/daily.length);
  daily.sort();
  console.log(JSON.stringify({quality:quality??'market',column,rows,births:total('births'),tm:total('tm'),fees:total('fees'),over20,p90:daily[Math.ceil(.9*daily.length)-1]}));
}
for(const q of [null,25,50,80,100])simulate(q,12);
for(const c of [11,13])simulate(50,c);
