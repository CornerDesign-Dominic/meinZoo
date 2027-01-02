import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, loadGame, buy, buildEnclosure, assign, buildStand, MONTH, upgradeEnclosure, resumeZoo, buildHabitat } from '../game.js';
import { pairOffer, partnerChoice, breedingOverview, pairInPen, ensureTaskBook, syncTutorialProgress, currentTutorialStep, activateTutorial,
  acknowledgeTutorialStep, skipTutorial, tutorialSteps, taskGroups, starterProgress, claimTask, chestDay, claimDailyChest } from '../tutorial.js';

test('new players progress through actual purchases and construction', () => {
  const zoo = newGame(0);
  ensureTaskBook(zoo, true);
  assert.equal(currentTutorialStep(zoo).id, 'buy');
  buy(zoo, 'ibex', 'w', 0);
  assert.equal(currentTutorialStep(zoo).id, 'build');
  const pen = buildEnclosure(zoo, zoo.animals[0].id);
  assert.equal(currentTutorialStep(zoo).id, 'settle');
  buy(zoo, 'ibex', 'm', 0);
  assert.equal(currentTutorialStep(zoo).id, 'settle');
  assert.equal(assign(zoo, zoo.animals[1].id, pen.id), true);
  assert.equal(currentTutorialStep(zoo).id, 'welfare');
  assert.equal(acknowledgeTutorialStep(zoo, 'buy'), false);
  assert.equal(acknowledgeTutorialStep(zoo, 'welfare'), true);
  assert.equal(currentTutorialStep(zoo).id, 'stand');
  buildStand(zoo, 'drinks');
  assert.equal(currentTutorialStep(zoo).id, 'breeding');
  assert.equal(acknowledgeTutorialStep(zoo, 'breeding'), true);
  assert.equal(currentTutorialStep(zoo), null);
  assert.equal(ensureTaskBook(zoo).status, 'completed');
  assert.equal(ensureTaskBook(zoo).completed.length, tutorialSteps.length);
  assert.equal(activateTutorial(zoo), null);
});

test('skip survives reload, can resume, and existing saves are not interrupted', () => {
  let zoo = newGame(0);
  ensureTaskBook(zoo, true);
  skipTutorial(zoo);
  zoo = loadGame(JSON.parse(JSON.stringify(zoo)), 0);
  assert.equal(currentTutorialStep(zoo), null);
  assert.equal(ensureTaskBook(zoo).status, 'skipped');
  assert.equal(activateTutorial(zoo).id, 'buy');
  buy(zoo, 'ibex', 'w', 0);
  syncTutorialProgress(zoo);
  zoo = loadGame(JSON.parse(JSON.stringify(zoo)), 0);
  assert.equal(currentTutorialStep(zoo).id, 'build');
  const existing = newGame(0);
  buy(existing, 'ibex', 'w', 0);
  buildEnclosure(existing, existing.animals[0].id);
  ensureTaskBook(existing);
  assert.equal(currentTutorialStep(existing), null);
  assert.equal(activateTutorial(existing).id, 'settle');
});

test('out-of-order actions persist, completion never regresses and rewards require explicit collection', () => {
  const zoo = newGame(0);
  ensureTaskBook(zoo, true);
  assert.equal(activateTutorial(zoo, 'stand').id, 'stand');
  buildStand(zoo, 'drinks');
  assert.equal(currentTutorialStep(zoo).id, 'buy');
  zoo.stands = [];
  assert.ok(syncTutorialProgress(zoo).completed.includes('stand'));
  assert.equal(zoo.taskBook.progress.stand, 'ready');
  assert.equal(zoo.tokens, 64);
});


test('Starter pairs take both currencies and the daily limit into account',()=>{
  const z=newGame(0);
  assert.deepEqual(pairOffer(z,'ibex',0),{price:48,affordable:true});
  assert.equal(pairOffer(z,'badger',0).affordable,true);
  assert.deepEqual(pairOffer(z,'wombat',0),{price:80,affordable:false});
  z.cash=1;
  assert.equal(pairOffer(z,'ibex',0).affordable,false);
  z.cash=8000;z.tokens=1000;
  for(let n=0;n<3;n++)buy(z,'ibex','w',0);
  assert.equal(pairOffer(z,'ibex',0).affordable,false);
});
function pairFixture(){
  const z=newGame(0);
  ensureTaskBook(z,true);
  z.tokens=500;
  buy(z,'ibex','w',0);
  const p=buildEnclosure(z,z.animals[0].id);
  buy(z,'ibex','w',0);
  buy(z,'ibex','m',0);
  return [z,p,...z.animals];
}
test('Only an adult unrelated pair completes the step, independent of temporary pauses',()=>{
  const [z,p,a,b,m]=pairFixture();
  assert.equal(partnerChoice(z,p).match,m);
  assert.ok(assign(z,b.id,p.id));
  assert.equal(currentTutorialStep(z).id,'settle');
  assert.equal(partnerChoice(z,p).sex,'m');
  assert.ok(assign(z,m.id,p.id));
  m.born=z.time;
  assert.equal(currentTutorialStep(z).id,'settle');
  m.born=a.born;
  a.parentIds=b.parentIds=m.parentIds=['same-parent'];
  assert.equal(pairInPen(z,p),false);
  assert.equal(currentTutorialStep(z).id,'settle');
  assert.match(breedingOverview(z,p).status,/verwandt/);
  m.parentIds=[];
  p.breedingPaused=true;
  assert.equal(currentTutorialStep(z).id,'welfare');
  assert.equal(breedingOverview(z,p).next,null);
  assert.equal(breedingOverview(z,p).status,'Zucht pausiert');
});
test('Breeding overview counts available partners and keeps existing pregnancies visible',()=>{
  const [z,p,a,b,m]=pairFixture();
  assign(z,m.id,p.id);
  assign(z,b.id,p.id);
  assert.deepEqual(breedingOverview(z,p),{males:1,females:2,status:'Zucht aktiv',next:MONTH,due:null});
  a.pregnancy={due:3*MONTH};
  b.recoveryUntil=MONTH;
  assert.deepEqual(breedingOverview(z,p),{males:0,females:0,status:'Nachwuchs erwartet',next:null,due:3*MONTH});
  p.breedingPaused=true;
  assert.equal(breedingOverview(z,p).due,3*MONTH);
});

test('Zoostart: first four tasks fund a badger pair and habitat within one hour',()=>{
  let z=newGame(0);
  ensureTaskBook(z,true);
  skipTutorial(z);
  assert.ok(buy(z,'ibex','m',0));
  const pen=buildEnclosure(z,z.animals[0].id);
  assert.ok(buy(z,'ibex','w',0));
  assert.ok(assign(z,z.animals.at(-1).id,pen.id));
  assert.ok(buildStand(z,'drinks'));
  assert.ok(upgradeEnclosure(z,pen.id));
  for (const id of ['pair','expand','stand']) assert.ok(claimTask(z,id));
  assert.equal(z.tokens,41);
  resumeZoo(z,30*60000);
  assert.equal(claimTask(z,'guests300'),false);
  resumeZoo(z,60*60000);
  assert.ok(claimTask(z,'guests300'));
  assert.equal(z.tokens,66);
  z=loadGame(JSON.parse(JSON.stringify(z)),60*60000);
  assert.equal(claimTask(z,'guests300'),false);
  const second=buildHabitat(z,'badger');
  assert.ok(second);
  assert.equal(claimTask(z,'species2'),false);
  for(const sex of 'mw'){
    assert.ok(buy(z,'badger',sex,z.time));
    assert.ok(assign(z,z.animals.at(-1).id,second.id));
  }
  assert.equal(z.tokens,2);
  assert.ok(claimTask(z,'species2'));
  assert.equal(z.taskBook.tutorial.status,'skipped');
});

test('Zoostart: legacy gate counts actual visits across months without replaying reports',()=>{
  const z = newGame(0);
  buy(z,'ibex','w',0);
  buildEnclosure(z,z.animals[0].id);
  z.gate.lastMonth={entered:220,tickets:220};
  z.gate.entered=79;
  assert.equal(starterProgress(z).find(t=>t.id==='guests300').value,299);
  const report=resumeZoo(z,MONTH*2);
  assert.equal(z.gate.totalEntered,299+report.entries);
  assert.ok(claimTask(z,'guests300'));
  assert.equal(claimTask(z,'guests5000'),false);
  resumeZoo(z,MONTH*2);
  assert.equal(z.gate.totalEntered,299+report.entries);
});

test('Zoostart: all 12 rewards, both breeding records and no duplicate payouts',()=>{
  const z=newGame(0);
  ensureTaskBook(z,true);
  z.taskBook.tutorial.completed=['settle','stand'];
  z.breedingBook.ibex={normal:{born:4,released:4},albino:{born:1,released:1}};
  z.gate.totalEntered=5000;
  z.cash=100000;
  z.tokens=10000;
  for(const kind of ['ibex','badger','tiger']){
    const pen=buildHabitat(z,kind);
    for(const sex of 'mw'){
      assert.ok(buy(z,kind,sex,0));
      assert.ok(assign(z,z.animals.at(-1).id,pen.id));
    }
  }
  assert.ok(upgradeEnclosure(z,z.pens[0].id));
  const {cash,tokens}=z;
  const tasks=taskGroups[0].tasks;
  assert.equal(new Set(tasks.map(t=>t.id)).size,12);
  assert.ok(starterProgress(z).every(t=>t.status==='ready'));
  z.animals=[];
  for(const t of tasks){
    assert.ok(claimTask(z,t.id),t.id);
    assert.equal(claimTask(z,t.id),false);
  }
  assert.equal(z.cash-cash,11000);
  assert.equal(z.tokens-tokens,125);
  assert.ok(starterProgress(z).every(t=>t.status==='claimed'));
});

test('Tageskiste: all 100 tickets match the six agreed prizes and pay exactly once',()=>{
  const counts={};
  for(let n=0;n<100;n++){
    const z=newGame(0);
    const {cash,tokens}=z;
    assert.ok(claimDailyChest(z,0,chestDay(0),()=> (n+.5)/100));
    const key=[z.cash-cash,z.tokens-tokens].join('/');
    counts[key]=(counts[key]??0)+1;
    const restored=loadGame(JSON.parse(JSON.stringify(z)),0);
    assert.equal(claimDailyChest(restored,0,chestDay(0),()=>assert.fail('reroll')),false);
    assert.deepEqual(restored.taskBook.dailyChest,z.taskBook.dailyChest);
    assert.deepEqual(restored.taskBook.progress,{});
  }
  assert.deepEqual(counts,{'500/0':35,'1500/0':25,'0/3':20,'0/5':12,'0/10':7,'0/25':1});
});

test('Tageskiste: Berlin midnight, summer time, skipped days and clock rollback',()=>{
  const z=newGame(0);
  ensureTaskBook(z,true);
  z.taskBook.progress.pair='claimed';
  for(const [stamp,day] of [
    ['2027-01-01T22:59:59Z','2027-01-01'], ['2027-01-01T23:00:00Z','2027-01-02'],
    ['2027-07-12T21:59:59Z','2027-07-12'], ['2027-07-12T22:00:00Z','2027-07-13']
  ]){
    const time=Date.parse(stamp);
    assert.equal(chestDay(time),day);
    assert.ok(claimDailyChest(z,time,day,()=>.999));
    assert.equal(claimDailyChest(z,time,day),false);
  }
  assert.equal(z.tokens,64+4*25);
  assert.equal(claimDailyChest(z,0,chestDay(0)),false);
  assert.equal(z.taskBook.progress.pair,'claimed');
  assert.equal(z.taskBook.tutorial.status,'active');
});
