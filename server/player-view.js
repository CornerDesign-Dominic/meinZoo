// Fields are opt-in. A new simulation field must never become public simply
// because it was added to the stored animal or the server checkpoint.
const fields=list=>list.split(' ');
const zooFields=fields('zooId ownerUid revision version identityVersion time updated cash tokens carry outstanding nextId nurseryPlaces releaseReserve ledger lastLedger gate diary log breedingBook research shopPurchases pens stands entranceDesign groupOrder zooPlacement taskBook');
const animalFields=fields('id globalId kind name sex pen bred born seniorAge lengthMm generation breederZooId parents parentNames parentIds ancestors albino traitKnown enteredAt recoveryUntil retryAt nextAttempt nursery nurserySlot nurseryGraduate');
const geneFields=fields('longevity size charisma fertility');
function pick(source,keys){
  return Object.fromEntries(keys.filter(k=>Object.hasOwn(source,k)).map(k=>[k,source[k]]));
}

export function display(z){
  const animals=z.animals.map(a=>{
    const visible=pick(a,animalFields);
    visible.genes=pick(a.genes,geneFields);
    if(a.traitKnown===true)visible.carrier=!!a.carrier;
    if(a.pregnancy)visible.pregnancy={due:a.pregnancy.due,father:{name:a.pregnancy.father.name}};
    if(a.pendingRelease)visible.pendingRelease=pick(a.pendingRelease,['stage','pen','reason']);
    return visible;
  });
  return JSON.stringify({...pick(z,zooFields),animals},function(key,value){
    if(key==='privateState'||key==='carrier'&&this.traitKnown!==true)return undefined;
    return value;
  });
}
