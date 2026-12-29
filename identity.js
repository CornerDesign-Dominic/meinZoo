// Keep numeric handles for rendering. Global IDs survive moves between zoos.
export function globalId(prefix) {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return prefix + '_' + Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('');
}

export function founderOrChild(zoo, parents) {
  return {
    globalId: globalId('an'),
    breederZooId: parents ? zoo.zooId : null,
    generation: parents ? childGeneration(...parents) : 1,
    parentIds: parents ? parents.map(a => a.globalId ?? legacyId(zoo,a.id)) : [],
  };
}

function childGeneration(a,b) {
  return a?.generation && b?.generation ? 1 + Math.max(a.generation,b.generation) : null;
}

// Migrated relatives can already have left the zoo. Give their references
// the same namespaced ID throughout the old family tree.
const legacyId = (zoo,id) => 'an_' + zoo.zooId + '_' + id;
export function ensureIdentities(zoo) {
  zoo.zooId ??= globalId('z');
  for (const p of zoo.pens) p.globalId ??= globalId('pen');
  for (const b of zoo.stands) b.globalId ??= globalId('shop');
  const byId = new Map(zoo.animals.map(a => [a.id,a]));
  for (const a of zoo.animals) {
    a.globalId ??= legacyId(zoo,a.id);
    if (!a.bred) a.generation ??= 1;
    if (a.breederZooId === undefined) a.breederZooId = a.bred ? zoo.zooId : null;
  }
  for (const a of zoo.animals) {
    const parents = a.parents ?? [];
    a.parentIds ??= parents.map(id => byId.get(id)?.globalId ?? legacyId(zoo,id));
    if (a.bred) a.generation ??= childGeneration(...parents.map(id => byId.get(id)));
    const father = a.pregnancy?.father;
    if (father) {
      father.globalId ??= byId.get(father.id)?.globalId ?? legacyId(zoo,father.id);
      father.generation ??= byId.get(father.id)?.generation ?? null;
    }
  }
  zoo.identityVersion = 1;
  return zoo;
}

// Server actions can capture removals, including automatic release at birth.
// The local game does not accumulate a second copy of the zoo.
const observers = new WeakMap();
export function recordDepartures(zoo, receive) {
  observers.set(zoo,receive);
  return () => observers.delete(zoo);
}
export function departing(zoo, animal, reason) {
  observers.get(zoo)?.(animal,reason);
}
