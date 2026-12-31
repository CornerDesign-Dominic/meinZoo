import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, loadGame, buy, buildEnclosure, assign, buildStand, MONTH } from '../game.js';
import { pairOffer, partnerChoice, breedingOverview, pairInPen, ensureTaskBook, syncTutorialProgress, currentTutorialStep, activateTutorial,
  acknowledgeTutorialStep, skipTutorial, tutorialSteps, taskGroups } from '../tutorial.js';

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

test('out-of-order actions persist, completion never regresses and no reward is configured', () => {
  const zoo = newGame(0);
  ensureTaskBook(zoo, true);
  assert.equal(activateTutorial(zoo, 'stand').id, 'stand');
  buildStand(zoo, 'drinks');
  assert.equal(currentTutorialStep(zoo).id, 'buy');
  zoo.stands = [];
  assert.ok(syncTutorialProgress(zoo).completed.includes('stand'));
  assert.ok(taskGroups.every(group => !group.tasks.length));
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
