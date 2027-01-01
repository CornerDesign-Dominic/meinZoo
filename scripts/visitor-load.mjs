// Run with node scripts/visitor-load.mjs. Optional --browser requires Playwright
// and Chromium (set CHROMIUM to a local executable if needed).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import {
  newGame, species, enclosurePlans, concessions, buildStand, advance, resumeZoo,
  loadGame, stats, visitorCounts, applyZooLayout, DAY, MONTH
} from '../game.js';
import { tourGeometry, walkSegment } from '../tours.js';

function fixture(count) {
  // Synthetic expansion: repeat the released species under distinct enclosure
  // IDs. Adult groups are at their species limits. Breeding stays paused.
  const z = newGame(0);
  z.cash = 1e7;
  const kinds = Object.keys(species);
  for (let i=0; i<count; i++) {
    const kind = kinds[i % kinds.length], info = species[kind];
    const id = z.nextId++, { area, fence, max } = enclosurePlans[kind];
    z.pens.push({ id, globalId:'pen_'+id, kind, area, fence, capacity:max, breedingPaused:true });
    for (const sex of ['m','w']) {
      for (let n=0; n<info.adultGroup[sex][1]; n++) {
        const animal = z.nextId++;
        z.animals.push({
          id:animal, globalId:'an_'+animal, kind, pen:id, sex,
          name:info.name+' '+animal, born:-info.adult[sex]*DAY,
          genes:{ longevity:90, fertility:90, charisma:90, size:90 },
          lengthMm:Math.round(info.bodyLength[1]*10), albino:z.animals.length%2===0
        });
      }
    }
  }
  const order = z.pens.map(p=>p.id);
  for (const [i,kind] of Object.keys(concessions).entries()) {
    assert.ok(buildStand(z,kind));
    Object.assign(z.stands.at(-1),{level:3,places:3,register:6,menu:concessions[kind].products.map(p=>p.id)});
    order.splice(Math.round(count*(.15+.3*i)),0,z.stands.at(-1).id);
  }
  z.zooPlacement = { order, groups:[] };
  return loadGame(z,0);
}

const round = value=>Math.round(value*100)/100;
function time(fn) {
  const start = performance.now();
  fn();
  return round(performance.now()-start);
}
function p95(list) {
  return round([...list].sort((a,b)=>a-b)[Math.ceil(list.length*.95)-1]);
}

function positions(z) {
  const geometry = tourGeometry(z);
  return new Map(z.gate.groups.map(group=>{
    const {from,to,fraction}=walkSegment(group,z.time,geometry);
    const x=from+(to-from)*fraction;
    assert.ok(Number.isFinite(x) && x>=-1e-8 && x<=1+1e-8);
    return [group.id,x];
  }));
}

function benchmark(count) {
  const z=fixture(count);
  const monthly=stats(z).guests;
  const warmMs=time(()=>advance(z,MONTH/2));
  const {present}=visitorCounts(z);
  const snapshot=JSON.stringify(z);
  const bytes=Buffer.byteLength(snapshot);
  const stringifyMs=time(()=>JSON.stringify(z));
  const ticks=[], changes=[];
  let checked=0;
  for(let n=0;n<12;n++){
    const order=[...z.zooPlacement.order];
    if(n%2) order.reverse();
    else order.push(...order.splice(0,Math.ceil(order.length/3)));
    const before=positions(z);
    const money=z.cash, gate=visitorCounts(z);
    changes.push(time(()=>applyZooLayout(z,{order,groups:[]})));
    assert.deepEqual(z.zooPlacement.order,order);
    assert.deepEqual(visitorCounts(z),gate);
    assert.equal(z.cash,money);
    for(const [id,x] of positions(z)){
      assert.ok(Math.abs(before.get(id)-x)<1e-7,'position changed on reorder: '+id);
      checked++;
    }
    for(let i=0;i<10;i++) ticks.push(time(()=>advance(z,1000)));
    for(const [id,x] of positions(z)) {
      if(before.has(id)) assert.ok(x+1e-7>=before.get(id),'backtracking: '+id);
    }
    for(const s of z.stands) assert.ok((s.queue?.length??0)<=s.places);
  }
  assert.ok(z.stands.every(s=>s.sold>0));
  const restored=loadGame(JSON.parse(JSON.stringify(z)),z.updated);
  assert.deepEqual(visitorCounts(restored),visitorCounts(z));
  const offline=fixture(count);
  let report;
  const offlineMs=time(()=>{report=resumeZoo(offline,DAY);});
  assert.equal(report.entries,monthly*12);
  assert.ok(report.donations>0 && Object.values(report.sales).every(v=>v>0));
  assert.ok(Number.isFinite(offline.cash));
  console.log(JSON.stringify({pens:count,animals:z.animals.length,monthly,present,bytes,stringifyMs,warmMs,
    reorders:changes.length,checked,reorderP95Ms:p95(changes),tickP95Ms:p95(ticks),
    offline24hMs:offlineMs,entries24h:report.entries,donations24h:report.donations,sales24h:report.sales}));
  return JSON.parse(snapshot);
}

for(const count of [10,100]){
  const z=benchmark(count);
  if(count===100 && process.argv.includes('--browser')) await browserBenchmark(z);
}

// Isolate the moving visitors. Use production sprites, styles, panel sizing,
// simulation and local saves, leaving the animal scenes and account out.
async function browserBenchmark(zoo) {
  const { chromium }=createRequire(import.meta.url)('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.origin!=='http://zoo.test') return route.abort();
      if(url.pathname==='/') return route.fulfill({contentType:'text/html',body:
        '<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/species.css"><div class="pixel-zoo" style="height:84dvh"></div>'});
      if(!/^\/(?:assets\/(?:fonts\/)?)?[\w.-]+\.(js|css|webp|woff2)$/.test(url.pathname)) return route.abort();
      const type={js:'text/javascript',css:'text/css',webp:'image/webp',woff2:'font/woff2'}[url.pathname.split('.').at(-1)];
      const body=await readFile(new URL('..'+url.pathname,import.meta.url));
      return route.fulfill({contentType:type,body});
    });
    await page.goto('http://zoo.test/');
    const result=await page.evaluate(async z=>{
      const {attachVisitors,syncVisitors}=await import('/visitors.js');
      const {applyZooLayout,advance}=await import('/game.js');
      const {standAttributes}=await import('/pixel-zoo.js');
      const root=document.querySelector('.pixel-zoo');
      const items=new Map([...z.pens,...z.stands].map(item=>[item.id,item]));
      function render(){
        const panels=z.zooPlacement.order.map(id=>{
          const {kind,area}=items.get(id);
          return '<button class="pixel-panel pixel-'+kind+'" '+(area?'':standAttributes(items.get(id)))+' data-visitor-type="'+(area?'pen':'stand')+'" data-id="'+id+'" data-visitor-kind="'+kind+'"></button>';
        }).join('');
        root.innerHTML='<div class="pixel-scroll"><div class="pixel-track"><div class="pixel-panels"><div class="pixel-panel pixel-entrance"></div>'+panels+
          '<div class="pixel-panel pixel-plot"></div></div><div class="pixel-path"></div><div class="visitor-layer"></div></div></div>';
        const busy=z.stands.reduce((a,b)=>(a.queue?.length??0)>(b.queue?.length??0)?a:b);
        const stand=root.querySelector('[data-id="'+busy.id+'"]');
        root.firstElementChild.scrollLeft=stand.offsetLeft;
        attachVisitors(root,z);
      }
      render();
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      for(let i=0;i<15;i++) await frame();
      const deltas=[];
      let peak=0,last=await frame(),saved=last;
      const states=new Set();
      for(let i=0;i<120;i++){
        const now=await frame();
        if(now-saved>=1000){
          advance(z,Math.floor(now-saved));
          localStorage.setItem('test',JSON.stringify(z));
          saved=now;
          syncVisitors(z);
        }
        if(i===60){
          applyZooLayout(z,{order:[...z.zooPlacement.order].reverse(),groups:[]});
          render();
        }
        peak=Math.max(peak,root.querySelectorAll('.sim-visitor').length);
        for (const node of root.querySelectorAll('[data-visitor-state]')) {
          if (!node.style.transform || node.style.transform.includes('NaN')) throw Error('Invalid position');
          states.add(node.dataset.visitorState);
        }
        deltas.push(now-last);
        last=now;
      }
      return {peak,deltas,states:[...states]};
    },zoo);
    assert.deepEqual(errors,[]);
    assert.ok(result.peak>0);
    const {peak,deltas}=result;
    console.log(JSON.stringify({chromium:browser.version(),viewport:'390x844',visitorLayerOnly:true,
      peakRenderedVisitors:peak,states:result.states,frames:deltas.length,fps:round(1000*deltas.length/deltas.reduce((a,b)=>a+b)),frameP95Ms:p95(deltas)}));
  } finally { await browser.close(); }
}
