import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, loadGame, buildStand, configureStand, standWidth } from '../game.js';
import { processOrder, planOrders, menuOf, averageService, chanceAt, serviceTime, waitingParties, trade } from '../trading.js';
import { tourGeometry, planTour, attractions, arrival, walkSegment, visitPens } from '../tours.js';

import { buttonCommand } from '../cloud-client.js';
import { validate, apply } from '../server/actions.js';

test('Stand settings are validated against the server zoo and paid only once',()=>{
  const z=newGame(0);
  buildStand(z,'food');
  const id=z.stands[0].id;
  function command(setting,value,product=''){
    const [action,args]=buttonCommand(z,{action:'stand-setting',setting,id,product,value:String(value)});
    return validate({action,args,zooId:'z',requestId:'r',revision:0});
  }
  assert.ok(apply(z,command('price',1.4,'burger')));
  assert.equal(z.stands[0].prices.burger,1.4);
  assert.ok(!apply(z,command('price',3,'orange')));
  assert.throws(()=>command('price',-1,'burger'));
  assert.throws(()=>command('price',1.41,'burger'));
  assert.ok(!apply(z,command('register',0.1)));
  assert.ok(!apply(z,command('places',2)));
  const cash=z.cash, upgrade=command('register',1);
  assert.ok(apply(z,upgrade));
  assert.ok(!apply(z,upgrade));
  assert.equal(z.cash,cash-250);
});

test('Each visitor picks one product, then rolls once at the price on entry',()=>{
  const z=newGame(0);
  buildStand(z,'food');
  const s=z.stands[0],g={id:2,size:3,until:0};
  const set=(k,p,v)=>configureStand(z,s.id,k,p,v);
  assert.ok(set('menu','burger',1));
  assert.deepEqual(menuOf(s).map(p=>p.id),['burger']);
  assert.ok(!set('menu','burger',0));
  assert.ok(!set('price','lemon',2));
  assert.ok(!set('price','burger',2.1));
  s.level=2;
  assert.ok(set('menu','hotdog',1));
  assert.ok(set('price','burger',1.4));
  const draws=[0,.69,.8,.55,.99,.54];
  planOrders(g,[s],()=>draws.shift());
  assert.deepEqual(draws,[]);
  assert.deepEqual(g.orders.food,[{id:'hotdog',price:1},{id:'burger',price:1.4}]);
  assert.ok(set('menu','burger',0));
  assert.ok(set('price','burger',0.9));
  processOrder(s,g,0,0);
  const restored=loadGame(JSON.parse(JSON.stringify(z)));
  assert.equal(trade(restored,null,g.until).sales.food,2.4);
  assert.deepEqual(restored.stands[0].units,{hotdog:1,burger:1});
  assert.equal(restored.stands[0].goods,1.4);
  assert.equal(chanceAt(menuOf(s)[0],0.6),100);
});

test('Upgrades require funds and respect each level. Existing visits retain service duration',()=>{
  const z=newGame(0);
  buildStand(z,'drinks');
  const s=z.stands[0], set=(k,v)=>configureStand(z,s.id,k,'',v);
  const g={id:4,until:0,wants:{drinks:1}};
  processOrder(s,g,0,0);
  const finish=serviceTime(s,g);
  z.cash=0;
  assert.ok(!set('register',1));
  z.cash=20000;
  for(let i=1;i<=3;i++){
    s.level=i;
    assert.equal(standWidth(i),20+i*10);
    if(i>1)assert.ok(set('places',i));
    assert.ok(!set('places',i+1));
    assert.ok(!set('register',2*i));
    assert.ok(set('register',2*i-1));
    assert.ok(set('register',2*i));
    assert.ok(!set('register',2*i+1));
    assert.equal(averageService(s),5000-i*200);
  }
  assert.equal(s.queue[0].finish,finish);
  assert.equal(serviceTime(s,g),finish-600);
  assert.equal(z.cash,5750);
});

test('Decimal prices, bonus and the permanent upgrade schedule',()=>{
  const z=newGame(0);
  buildStand(z,'drinks');
  const s=z.stands[0],p=menuOf(s)[0];
  assert.equal(chanceAt(p,0.5),90);
  assert.equal(chanceAt(p,0.4,2),100);
  assert.equal(chanceAt(p,0.6,2),85);
  assert.equal(chanceAt(p,1.5,2),0);
  assert.ok(!configureStand(z,s.id,'price','lemon',0.2));
  assert.ok(configureStand(z,s.id,'price','lemon',0.6));
  s.level=2;
  assert.ok(configureStand(z,s.id,'menu','orange',1));
  const g={size:4}, draws=[0,.849,0,.85,.7,.699,.7,.70];
  planOrders(g,[s],()=>draws.shift());
  assert.deepEqual(g.orders.drinks,[{id:'lemon',price:0.6},{id:'orange',price:0.7}]);
});

test('V215 refunds retired buildings and upper levels only once',()=>{
  const z=newGame(0);
  buildStand(z,'drinks');
  const cash=z.cash;
  Object.assign(z.stands[0],{level:5,invested:31000,lines:{0:[1],1:[2]},queue:[1,2]});
  z.stands.push({id:42,level:2,kind:'merch',invested:6000,lines:{},queue:[1]});
  const a=loadGame(z), b=loadGame(structuredClone(a));
  for(const copy of [a,b]){
    assert.equal(copy.cash,cash+30005);
    assert.deepEqual(copy.stands.map(s=>s.level),[3]);
    assert.deepEqual(copy.stands[0].lines,{0:[1,2]});
    assert.ok(!buildStand(copy,'merch'));
  }
});

test('V214 stand resize on load preserves pending sales and current checkout exactly once',()=>{
  const z=newGame(0);
  buildStand(z,'drinks');
  const stand=z.stands[0];
  delete stand.lines;
  const site=attractions({...z,stands:[{...stand,level:5}]},[],()=>0);
  const g={id:7,start:0,size:1};
  planTour(g,site);
  const at=arrival(g,0),finish=at+30000;
  z.time=at+1000;
  g.waits={0:{duration:30000,service:30000,position:0}};
  g.until+=30000;
  g.purchased={drinks:true};
  stand.queue=[finish];
  z.gate.groups=[g];
  visitPens(z,site,z.time);
  const loaded=loadGame(structuredClone(z));
  const again=loadGame(structuredClone(loaded));
  assert.deepEqual(again.gate.groups,loaded.gate.groups);
  assert.deepEqual(again.stands[0].lines,{0:[finish]});
  const segment=walkSegment(again.gate.groups[0],z.time,tourGeometry(again));
  assert.equal(segment.depart,finish);
  const shops=attractions(again,[],()=>0);
  assert.equal(trade(again,shops,finish).sales.drinks,2);
  assert.equal(trade(again,shops,finish+1).sales.drinks,0);
  assert.equal(waitingParties(again.stands[0]),0);
});
