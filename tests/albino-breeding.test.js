import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,loadGame,buy,buildEnclosure,assign,advance,inheritTraits,albinoChance,
  analyzeAnimal,traitStatus,visibleAlbinoChance,attemptCount,pregnancyRate,deathRisk,
  seniorAge,animalGenes,geneQuality,species,MONTH,DAY} from '../game.js';

function setup() {
  const z = newGame(0);
  buy(z,'fox','m',0);
  buildEnclosure(z,1);
  buy(z,'fox','w',0);
  assign(z,3,2);
  return z;
}
const parents = [{}, {carrier:true}, {albino:true,carrier:true}];

test('one independent draw per offspring, exclusive outcomes for all nine parental combinations', t => {
  const expected = [
    [[0,5],[0,25],[0,50]],
    [[0,25],[10,50],[20,60]],
    [[0,50],[20,60],[30,70]],
  ];
  let draw;
  t.mock.method(Math,'random',()=>draw);
  for (const [i,a] of parents.entries()) for (const [j,b] of parents.entries()) {
    let visible=0,hidden=0;
    for(let k=0;k<100;k++){
      draw=(k+.5)/100;
      const child=inheritTraits(a,b);
      if(child.albino) visible++;
      else if(child.carrier) hidden++;
      assert.equal(child.traitKnown,child.albino || (i===2 && j===2));
    }
    assert.deepEqual([visible,hidden],expected[i][j]);
    assert.equal(albinoChance(a,b),visible);
  }
});

test('purchases and previous saves remain known, new tests require a lab and funds exactly once',()=>{
  let z=setup();
  assert.ok(z.animals.every(a=>traitStatus(a)==='normal'));
  const [a,b]=z.animals;
  Object.assign(a,{bred:true,traitKnown:false,carrier:true});
  assert.equal(visibleAlbinoChance(a,b),0);
  b.carrier=true;
  assert.equal(visibleAlbinoChance(a,b),null);
  assert.equal(analyzeAnimal(z,a.id),false);
  z.research.unlocked=true;
  z.cash=249;
  assert.equal(analyzeAnimal(z,a.id),false);
  z.cash=500;
  assert.ok(analyzeAnimal(z,a.id));
  assert.equal(z.cash,250);
  assert.equal(visibleAlbinoChance(a,b),10);
  delete b.traitKnown;
  delete b.genes.fertility;
  z=loadGame(structuredClone(z));
  assert.equal(z.animals[1].genes.fertility,50);
  for(const animal of z.animals){
    assert.equal(traitStatus(animal),'carrier');
    assert.equal(analyzeAnimal(z,animal.id),false);
  }
  assert.equal(z.cash,250);
});

test('visible birth identifies mother and real father even after pregnancy was saved',t=>{
  let z=setup();
  for(const a of z.animals) Object.assign(a,{carrier:true,traitKnown:false,bred:true});
  z.animals[1].pregnancy={father:structuredClone(z.animals[0]),due:0,litter:[1,1]};
  z=loadGame(structuredClone(z));
  t.mock.method(Math,'random',()=>0);
  advance(z,0);
  assert.deepEqual(z.animals.map(traitStatus),['carrier','carrier','albino']);
});

test('fertility affects attempts and conception independently of carrier status',()=>{
  const a={kind:'lion',genes:80};
  assert.equal(attemptCount(a,.2999),2);
  assert.equal(attemptCount(a,.30),1);
  assert.equal(attemptCount({genes:0},.50),0);
  assert.equal(attemptCount({genes:50},.99),1);
  assert.equal(attemptCount({genes:100},.499),2);
  assert.ok(Math.abs(pregnancyRate(.1,a)-.115)<1e-10);
  assert.equal(pregnancyRate(.2,{genes:100}),.25);
  assert.equal(seniorAge(a),14.4);
  assert.equal(deathRisk(a,12,16),0);
  assert.ok(deathRisk(a,16,17)<deathRisk(a,19,20));
  assert.ok(deathRisk(a,16,17)<deathRisk({...a,genes:10},16,17));
  assert.ok(Math.abs(1-deathRisk(a,16,20)-(1-deathRisk(a,16,18))*(1-deathRisk(a,18,20)))<1e-10);
  assert.equal(animalGenes(a).fertility,80);
  assert.equal(geneQuality(a),80);
});

test('a second attempt may succeed after a failure with a single eligible female',t=>{
  const z=setup();
  z.animals[0].genes.fertility=100;
  z.animals[0].nextAttempt=0;
  let missed=false;
  t.mock.method(Math,'random',()=>{
    if(z.animals[1].retryAt===MONTH && !missed){missed=true;return .99;}
    return 0;
  });
  advance(z,0);
  assert.ok(missed && z.animals[1].pregnancy);
});

test('maximum group sizes and repeat attempts respect pregnancy and family constraints',t=>{
  assert.deepEqual(Object.values(species).map(s=>s.adultGroup.m[1]).sort(),[1,1,1,2,2]);
  assert.equal(species.fox.adultGroup.w[1],6);
  const z=setup();
  z.animals[0].genes.fertility=100;
  z.tokens=100;
  buy(z,'fox','w',0);
  assign(z,4,2);
  t.mock.method(Math,'random',()=>0);
  advance(z,MONTH);
  assert.ok(z.animals[1].pregnancy && z.animals[2].pregnancy);
  assert.equal(z.animals[1].pregnancy.due,z.animals[2].pregnancy.due);
});

test('holding pauses age and mortality even for very old animals',t=>{
  const z=newGame(0);
  buy(z,'fox','m',0);
  z.animals[0].born=-40*DAY;
  t.mock.method(Math,'random',()=>0);
  advance(z,1000);
  assert.equal(z.time-z.animals[0].born,40*DAY);
});

test('mixed litter from two albinos has four free, permanent results',t=>{
  const z=setup();
  const [father,mother]=z.animals;
  father.albino=mother.albino=true;
  mother.pregnancy={due:0,father:structuredClone(father),litter:[4,4]};
  // The draw for the first child is low, then the remaining children get high draws.
  t.mock.method(Math,'random',()=>z.animals.length===2 ? .01 : .9);
  advance(z,0);
  const loaded=loadGame(structuredClone(z));
  loaded.research.unlocked=true;
  const children=loaded.animals.slice(2);
  assert.deepEqual(children.map(traitStatus),['albino','carrier','carrier','carrier']);
  for(const child of children) assert.equal(analyzeAnimal(loaded,child.id),false);
});
