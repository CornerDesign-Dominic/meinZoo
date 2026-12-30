import {display} from './player-view.js';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {initialDocuments,paths,schemaVersion} from './firestore-model.js';
import {CommandError} from './actions.js';
import {createPlayerZoo} from './engine.js';
import {loadGame,applyHoldingLimits,prepareSpeciesRetirement,migrateRetiredSpecies} from '../game.js';
import {ensureTaskBook} from '../tutorial.js';

const fail=code=>{throw new CommandError(code)};
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const clean=value=>JSON.parse(JSON.stringify(value));
const checked=data=>{
  if(data?.schemaVersion!==schemaVersion)fail('failed-precondition');
  return data;
};

// Private simulation checkpoint. Keep the high-churn gate separate from
// animals and history. No per-animal reads to simulate a large zoo.
function checkpoint(z){
  const {animals,gate,diary,...core}=z;
  const chunks=new Map(), manifest={};
  for(const [name,value] of Object.entries({core,animals,gate,diary})){
    const compressed=gzipSync(JSON.stringify(value),{level:1});
    manifest[name]=[];
    for(let i=0;i<compressed.length;i+=512000){
      const bytes=compressed.subarray(i,i+512000);
      const key=name+'-'+manifest[name].length;
      manifest[name].push(digest(bytes));
      chunks.set(key,{bytes,schemaVersion});
    }
  }
  return {chunks,manifest};
}

function project(z){
  const docs=initialDocuments(z,z.ownerUid);
  docs.delete(paths.player(z.ownerUid));
  return docs;
}
function write(db,tx,z,before,previous,archives=new Map()){
  const {chunks,manifest}=checkpoint(z);
  const player=db.doc(paths.player(z.ownerUid));
  const pointer={zooId:z.zooId,revision:z.revision,manifest,schemaVersion,projectionVersion:2};
  if(previous)tx.update(player,pointer);
  else tx.create(player,pointer);
  for(const [section,hashes] of Object.entries(manifest)){
    const old=previous?.manifest[section]??[];
    for(let i=0;i<Math.max(old.length,hashes.length);i++){
      if(old[i]===hashes[i])continue;
      const key=section+'-'+i, ref=db.doc(paths.simulation(z.zooId,key));
      if(i>=hashes.length)tx.delete(ref);
      else tx.set(ref,chunks.get(key));
    }
  }
  const after=project(z);
  // Replace obsolete fields once, atomically with the checkpoint and version marker.
  const migrate=previous && !previous.projectionVersion;
  const root=paths.zoo(z.zooId);
  for(const [path,data] of archives)after.set(path,clean(data));
  for(const [path,data] of after){
    const ref=db.doc(path);
    // Never let an imported ID replace an existing zoo or animal.
    if(!before.has(path))tx.create(ref,data);
    else if((migrate && (path===root || path.startsWith(root+'/buildings/') ||
            before.get(path).location==='holding')) || !isDeepStrictEqual(before.get(path),data))
      tx.set(ref,data);
  }
  for(const path of before.keys())if(!after.has(path))tx.delete(db.doc(path));
}

async function restore(db,tx,uid,pointer){
  const {manifest,zooId,revision}=checked(pointer);
  const refs=[];
  for(const [name,hashes] of Object.entries(manifest))
    hashes.forEach((_,i)=>refs.push(db.doc(paths.simulation(zooId,name+'-'+i))));
  const snaps=await tx.getAll(...refs);
  let index=0;
  const parts={};
  for(const [name,hashes] of Object.entries(manifest)){
    const bytes=hashes.map(hash=>{
      const data=checked(snaps[index++].data());
      if(digest(data.bytes)!==hash)fail('data-loss');
      return data.bytes;
    });
    parts[name]=JSON.parse(gunzipSync(Buffer.concat(bytes)));
  }
  const {core,...rest}=parts;
  const z={...core,...rest};
  if(z.ownerUid!==uid || z.zooId!==zooId || z.revision!==revision)fail('data-loss');
  return z;
}

export class FirestoreStore {
  constructor(db,verifyNew){this.db=db;this.verifyNew=verifyNew}
  async open(uid,local,now=Date.now()){
    const db=this.db;
    return db.runTransaction(async tx=>{
      const existing=(await tx.get(db.doc(paths.player(uid)))).data();
      if(existing?.deleting)fail('cancelled');
      if(existing)return checked(existing);
      // A still-valid ID token must not restore a deleted account.
      await this.verifyNew?.(uid);
      if(local===true)return null; // Probe before transmitting any local save.
      let z;
      if(local===null)z=createPlayerZoo(uid,now);
      else {
        if(typeof local!=='string'||Buffer.byteLength(local)>6000000)fail('invalid-argument');
        const grant=db.doc('imports/'+uid);
        if((await tx.get(grant)).data()?.sha256!==digest(local))fail('permission-denied');
        const data=JSON.parse(local);
        if(data.ownerUid!==uid||data.version!==3)fail('failed-precondition');
        z=loadGame(data,now);
        z.updated=now;
        z.revision=0;
        delete z.pendingReturnReport;
        ensureTaskBook(z,false);
        tx.delete(grant);
      }
      write(db,tx,z,new Map());
      return {zooId:z.zooId,revision:z.revision,created:true};
    });
  }
  async transact(uid,id,execute){
    const db=this.db;
    const receipt=db.doc(paths.transaction(digest(JSON.stringify([uid,id]))));
    return db.runTransaction(async tx=>{
      const [old,player]=await tx.getAll(receipt,db.doc(paths.player(uid)));
      if(!player.exists)fail('permission-denied');
      if(player.data().deleting)fail('cancelled');
      const pointer=checked(player.data());
      const z=await restore(db,tx,uid,pointer);
      // Never project an obsolete animal using the new species catalog.
      // Preserve its old document path for atomic deletion in the same commit.
      const legacyProjects=z.research?.projects;
      const cleanState=prepareSpeciesRetirement(z).state;
      const before=project(cleanState);
      const animalIds=new Set(cleanState.animals.map(a=>a.id));
      const oldLocations=new Map(z.animals.map(a=>[a.id,a.pen]));
      const penIds=new Set(cleanState.pens.map(p=>p.id));
      for(const a of z.animals)if(!animalIds.has(a.id))before.set(paths.animal(a.globalId),{});
      for(const p of z.pens)if(!penIds.has(p.id))before.set(paths.enclosures(z.zooId,p.globalId),{});
      for(const kind of Object.keys(z.breedingBook??{}))if(!Object.hasOwn(cleanState.breedingBook??{},kind))before.set(paths.records(z.zooId,kind),{});
      // A surviving animal that was in an obsolete enclosure must also be rewritten.
      for(const a of cleanState.animals)if(oldLocations.get(a.id)!==a.pen)before.set(paths.animal(a.globalId),{});
      for(const kind of Object.keys(legacyProjects??{}))before.set(paths.research(z.zooId,kind),legacyProjects[kind]);
      if(old.exists){
        const {reply}=execute({previous:checked(old.data())});
        if(cleanState!==z||legacyProjects){
          migrateRetiredSpecies(z);
          if(z.research?.projects){delete z.research.projects;applyHoldingLimits(z);}
          write(db,tx,z,before,pointer);
        }
        return {...reply,state:display(z)};
      }
      const {archives,command,reply}=execute({zoo:z});
      write(db,tx,z,before,pointer,archives);
      tx.create(receipt,clean({command,reply,schemaVersion}));
      return {...reply,state:display(z)};
    });
  }
}
