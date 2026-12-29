// Server-only data contract. Never send the raw animal or simulation documents
// to clients. Persistence and authentication are separate rollout steps.
import { animalAppeal, lifeStage, traitStatus, species, DAY } from '../game.js';
import { recordDepartures } from '../identity.js';

export const schemaVersion = 1;
function key(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(value) || /^__.*__$/.test(value))
    throw new Error('Invalid document ID');
  return value;
}
const zooPath = id => 'zoos/' + key(id);
export const paths = {
  player: uid => 'players/' + key(uid),
  zoo: zooPath,
  animal: id => 'animals/' + key(id),
  market: id => 'market/' + key(id),
  transaction: id => 'transactions/' + key(id),
};
for (const name of ['enclosures','buildings','research','inventory','missions','achievements','records','simulation']) {
  paths[name] = (z,id) => zooPath(z) + '/' + name + '/' + key(id);
}
Object.freeze(paths);

function versioned(data) {
  return { ...data, schemaVersion };
}

// Allowlist only. No raw father snapshot, ancestor history or hidden trait.
export function animalDetail(a) {
  return versioned({
    id:key(a.globalId), kind:a.kind, name:a.name, sex:a.sex, genes:{...a.genes},
    breederZooId:a.breederZooId, parentIds:[...a.parentIds], generation:a.generation,
    born:a.born, seniorAge:a.seniorAge, lengthMm:a.lengthMm ?? null,
    trait:traitStatus(a), pregnancyDue:a.pregnancy?.due ?? null,
  });
}
export function animalDocument(z,a,pen) {
  if ((a.pen !== null && (!pen || pen.id !== a.pen)) || (a.pen === null && pen))
    throw new Error('Animal location mismatch');
  return versioned({
    ...animalDetail(a), ownerZooId:key(z.zooId), enclosureId:pen ? key(pen.globalId) : null,
    location:pen ? 'enclosure' : a.nursery ? 'nursery' : 'holding',
    status:'active', listingId:null, localId:a.id, bred:a.bred,
    privateState:{
      carrier:!!a.carrier, traitKnown:!!a.traitKnown, albino:!!a.albino,
      pregnancy:a.pregnancy ? structuredClone(a.pregnancy) : null,
      recoveryUntil:a.recoveryUntil ?? null, retryAt:a.retryAt ?? null,
      nextAttempt:a.nextAttempt ?? null, nurserySlot:a.nurserySlot ?? null,
      pendingRelease:a.pendingRelease ?? null,
    },
  });
}

// Replace the active document under the same ID. Archive even short-lived
// newborns that never occur in a snapshot of the active animals.
export function collectArchives(z,write) {
  return recordDepartures(z,(a,reason) => write(paths.animal(a.globalId),versioned({
    id:a.globalId, kind:a.kind, sex:a.sex, parentIds:[...a.parentIds],
    generation:a.generation, breederZooId:a.breederZooId,
    genes:{...a.genes}, lengthMm:a.lengthMm ?? null, albino:!!a.albino,
    status:reason, archiveZooId:z.zooId, ownerZooId:null, enclosureId:null, listingId:null,
    born:a.born, endedAt:z.time,
  })));
}

// One bounded group per call. Times are simulation milliseconds, never wall time.
export function enclosureDocument(z,pen,group) {
  let appeal=0,males=0,females=0,young=0,albinos=0,pregnant=0,next=Infinity;
  const members=group.map(a=>{
    if(a.pen!==pen.id || a.kind!==pen.kind)throw new Error('Wrong enclosure');
    const stage=lifeStage(z,a);
    if(stage==='Jungtier')young++;
    else if(a.sex==='m')males++;
    else females++;
    if(a.albino)albinos++;
    if(a.pregnancy)pregnant++;
    appeal+=animalAppeal(a);
    const transition = stage==='Jungtier' ? a.born+species[a.kind].adult[a.sex]*DAY :
      stage==='Erwachsen' ? a.born+a.seniorAge*DAY : null;
    const attempt = !pen.breedingPaused && stage==='Erwachsen' ? a.nextAttempt : null;
    for(const t of [transition,attempt,a.pregnancy?.due,a.recoveryUntil,a.retryAt])
      if(t!=null && t>=z.time && t<next)next=t;
    return {id:key(a.globalId),sex:a.sex,stage,albino:!!a.albino};
  });
  return versioned({id:key(pen.globalId),localId:pen.id,kind:pen.kind,capacity:pen.capacity,
    area:pen.area,fence:pen.fence,breedingPaused:!!pen.breedingPaused,
    storeMatured:!!pen.storeMatured,refillBreeders:!!pen.refillBreeders,
    autoRelease:pen.autoRelease ?? null,members,males,females,young,albinos,pregnant,
    appeal:Math.round(appeal*1e6)/1e6,nextEvent:Number.isFinite(next)?next:null});
}

// Bootstrap / migration only. Normal actions project only touched entities.
// Firestore does not accept undefined, nonfinite numbers or nested arrays.
export function initialDocuments(z,uid) {
  if (z.ownerUid != null && z.ownerUid !== uid) throw new Error('Zoo belongs to another account');
  const docs=new Map(),pens=new Map(),groups=new Map();
  function put(path,data) {
    if(docs.has(path))throw new Error('Duplicate document: '+path);
    const json=JSON.stringify(versioned(data),function(k,v){
      if(typeof v==='number'&&!Number.isFinite(v))throw new Error('Nonfinite value');
      if(Array.isArray(this)&&Array.isArray(v))throw new Error('Nested array');
      return v;
    });
    if(Buffer.byteLength(json)>800000)throw new Error('Split oversized document: '+path);
    docs.set(path,JSON.parse(json));
  }
  const id=key(z.zooId);
  put(paths.player(uid),{zooId:id});
  put(paths.zoo(id),{ownerUid:key(uid),revision:0,localVersion:z.version,
    time:z.time,lastSimulatedAt:z.updated,nextId:z.nextId,cash:z.cash,tokens:z.tokens,
    carry:z.carry,outstanding:z.outstanding??0,nurseryPlaces:z.nurseryPlaces,
    releaseReserve:z.releaseReserve??1000,researchUnlocked:z.research.unlocked,shopPurchases:z.shopPurchases??null});
  for(const p of z.pens){
    if(pens.has(p.id))throw new Error('Duplicate enclosure');
    pens.set(p.id,p);groups.set(p.id,[]);
  }
  for(const a of z.animals){
    put(paths.animal(a.globalId),animalDocument(z,a,pens.get(a.pen)));
    if(a.pen!==null)groups.get(a.pen).push(a);
  }
  let reputation=0;
  for(const p of z.pens){
    const summary=enclosureDocument(z,p,groups.get(p.id));
    put(paths.enclosures(id,p.globalId),summary);
    reputation+=summary.appeal;
  }
  docs.get(paths.zoo(id)).reputation=Math.round(reputation*1e6)/1e6;
  for(const b of z.stands)put(paths.buildings(id,b.globalId),b);
  for(const [kind,project] of Object.entries(z.research.projects))put(paths.research(id,kind),project);
  for(const [kind,records] of Object.entries(z.breedingBook))put(paths.records(id,kind),records);
  if(z.taskBook)put(paths.missions(id,'book'),z.taskBook);
  return docs;
}
