import test from 'node:test';
import assert from 'node:assert/strict';
import {overviewCache} from '../cloud-status.js';
const storage=()=>{
  const values=new Map();
  return {values,getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
};
const session={uid:'a',current:()=>true};
function zoo(){
  return {ownerUid:'a',revision:4,cash:100,tokens:50,animals:[{carrier:true}],pens:[],updated:45678};
}
test('only confirmed totals survive a reload, never local previews or private traits',()=>{
  const db=storage(),z=zoo(),cache=overviewCache(session,db);
  cache.confirm(z);
  z.cash=9000;z.animals.push({});
  const saved=overviewCache(session,db).read();
  assert.deepEqual(saved,{uid:'a',cash:100,tokens:50,animals:1,pens:0,revision:4,updated:45678});
  assert.equal(overviewCache({...session,uid:'b'},db).read(),null);
  assert.throws(()=>cache.confirm({...z,ownerUid:'b'}));
  cache.clear();
  assert.equal(cache.read(),null);
});
test('stale tabs cannot replace the last confirmed overview or use a switched account',()=>{
  let active=true;
  const db=storage(),a=overviewCache({...session,current:()=>active},db),b=overviewCache(session,db);
  a.confirm(zoo());
  b.confirm({...zoo(),revision:5,cash:200});
  assert.equal(a.confirm(zoo()),false);
  assert.equal(a.read().cash,200);
  active=false;
  assert.equal(a.read(),null);
  assert.throws(()=>a.confirm(zoo()));
});
test('unavailable storage and invalid data do not block recovery',()=>{
  const cache=overviewCache(session,{getItem:()=>'{',setItem(){throw Error('quota')}});
  assert.equal(cache.read(),null);
  cache.confirm(zoo());
  assert.equal(cache.read().cash,100);
});
