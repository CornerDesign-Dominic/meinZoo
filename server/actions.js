import * as game from '../game.js';
import { entranceDesigns, standDesigns } from '../pixel-zoo.js';
import { claimDailyChest, claimTask, starterTask, activateTutorial, skipTutorial, acknowledgeTutorialStep, tutorialStep } from '../tutorial.js';

export class CommandError extends Error {
  constructor(code) { super(code); this.code=code; }
}
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const id = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
const count = n => Number.isSafeInteger(n) && n >= 0;
const oneOf = (...choices) => value => choices.includes(value);
const known = data => key => typeof key === 'string' && Object.hasOwn(data,key);
const exact = (data,spec) => object(data) && Object.keys(data).length===Object.keys(spec).length &&
  Object.entries(spec).every(([key,test])=>Object.hasOwn(data,key) && test(data[key]));
const selection = ids => Array.isArray(ids) && ids.length>0 && ids.length<=100 &&
  ids.every(id) && new Set(ids).size===ids.length;
const animal={animalId:id}, pen={penId:id}, stand={standId:id};
const settings = Object.fromEntries(Object.entries(game.releaseDefaults).map(([key,v])=>
  [key, typeof v==='boolean' ? b=>typeof b==='boolean' : x=>count(x)&&x<=100]));
const commands = {
  layout:{placement:v=>exact(v,{
    order:items=>Array.isArray(items)&&items.length<=5000&&items.every(x=>count(x)||id(x)),
    groups:groups=>Array.isArray(groups)&&groups.length<=500&&groups.every(g=>exact(g,{
      id,name:s=>typeof s==='string'&&s.trim().length>0&&s.length<=40,
      items:items=>Array.isArray(items)&&items.length<=5000&&items.every(count)
    }))
  })},
  resume:{}, buy:{kind:known(game.species),sex:oneOf('m','w')},
  'build-habitat':{kind:known(game.species)}, 'assign-group':{animalIds:selection,...pen},
  build:animal, assign:{...animal,...pen}, move:animal, raise:{...animal,slot:n=>n===null||count(n)},
  release:animal, 'release-holding':{animalIds:selection}, 'return':animal, analyze:animal,
  'cancel-release':animal, 'retry-release':animal, 'enclosure-upgrade':pen, demolish:pen,
  'nursery-expand':{expected:count}, 'unlock-research':{},
  'breeding-automation':{...pen,setting:oneOf('breedingPaused','storeMatured','refillBreeders'),enabled:v=>typeof v==='boolean'},
  'configure-release':{...pen,reserve:count,settings:v=>exact(v,settings)},
  stand:{kind:known(game.concessions)}, 'stand-upgrade':stand,
  'stand-setting':{...stand,setting:oneOf('places','register','price','menu'),product:oneOf('',...Object.values(game.concessions).flatMap(c=>c.products.map(p=>p.id))),value:v=>Number.isFinite(v)&&count(v*10)},
  'entrance-design':{design:known(entranceDesigns)}, 'stand-design':{...stand,design:id},
  'daily-chest':{day:v=>typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v)},
  'task-claim':{id:v=>!!starterTask(v)},
  'tutorial-skip':{}, 'tutorial-select':{step:v=>v===null||!!tutorialStep(v)},
  'tutorial-read':{step:v=>!!tutorialStep(v)?.manual},
};

export function validate(data) {
  if(!exact(data,{requestId:id,zooId:id,revision:count,action:known(commands),args:object}) ||
    !exact(data.args,commands[data.action]))throw new CommandError('invalid-argument');
  // No references to mutable incoming data may survive asynchronous storage reads.
  return structuredClone(data);
}

// Resolve global references only inside the authenticated zoo, after catch-up.
export function apply(z,{action,args:a},now) {
  const subject = a.animalId && z.animals.find(x=>x.globalId===a.animalId);
  const p = a.penId && z.pens.find(x=>x.globalId===a.penId);
  const b = a.standId && z.stands.find(x=>x.globalId===a.standId);
  if((a.animalId&&!subject)||(a.penId&&!p)||(a.standId&&!b))return false;
  switch(action) {
    case 'layout': return game.applyZooLayout(z,a.placement);
    case 'resume': return true;
    case 'buy': return game.buy(z,a.kind,a.sex,now);
    case 'build-habitat': return !!game.buildHabitat(z,a.kind);
    case 'assign-group': {
      const byId = new Map(z.animals.map(animal => [animal.globalId,animal.id]));
      return game.assignGroup(z,a.animalIds.map(id=>byId.get(id)),p.id);
    }
    case 'build': return !!game.buildEnclosure(z,subject.id);
    case 'assign': return game.assign(z,subject.id,p.id);
    case 'move': return game.moveToHolding(z,subject.id);
    case 'raise': return game.moveToNursery(z,subject.id,a.slot??undefined);
    case 'nursery-expand': return game.expandNursery(z,a.expected);
    case 'return': return game.returnAnimal(z,subject.id);
    case 'release': return game.release(z,subject.id);
    case 'release-holding': {
      const ids=new Set(a.animalIds);
      const group=z.animals.filter(x=>ids.has(x.globalId)&&game.isInHolding(x));
      if(group.length!==ids.size || group.reduce((n,x)=>n+game.releaseReward(z,x).cost,0)>z.cash)return false;
      for(const x of group)if(!game.release(z,x.id))throw new Error('Batch release failed');
      return true;
    }
    case 'cancel-release': return game.cancelRelease(z,subject.id);
    case 'retry-release': return game.retryRelease(z,subject.id);
    case 'configure-release': return game.configureRelease(z,p.id,a.settings,a.reserve);
    case 'enclosure-upgrade': return game.upgradeEnclosure(z,p.id);
    case 'demolish': return game.demolish(z,p.id);
    case 'unlock-research': return game.unlockResearch(z);
    case 'analyze': return game.analyzeAnimal(z,subject.id);
    case 'breeding-automation': return !!p[a.setting]===a.enabled || game.setBreedingAutomation(p,a.setting);
    case 'stand': return game.buildStand(z,a.kind);
    case 'stand-setting': return game.configureStand(z,b.id,a.setting,a.product,a.value);
    case 'stand-upgrade': return game.upgradeStand(z,b.id);
    case 'entrance-design': z.entranceDesign=a.design; return true;
    case 'stand-design':
      if(!Object.hasOwn(standDesigns[b.kind],a.design))return false;
      b.design=a.design; return true;
    case 'daily-chest': return claimDailyChest(z,now,a.day);
    case 'task-claim': return claimTask(z,a.id);
    case 'tutorial-skip': skipTutorial(z); return true;
    case 'tutorial-select': return !!activateTutorial(z,a.step);
    case 'tutorial-read': return acknowledgeTutorialStep(z,a.step);
    default: throw new CommandError('invalid-argument');
  }
}
