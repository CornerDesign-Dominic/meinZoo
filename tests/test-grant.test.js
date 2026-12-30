import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,loadGame} from '../game.js';
import {verifyTestCode,testGrantAvailable,applyTestGrant,testGrant} from '../test-grant.js';
import {accountStore} from '../account-session.js';
const date=Date.parse('2026-12-30T18:00:00Z');
test('test grant is recorded per save and not paid twice, even across a reload',()=>{
  const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  const store=accountStore(storage,{uid:'guest',current:()=>true});
  const z=newGame(date);store.save(z);
  const old=loadGame(store.read(),date);
  const cash=old.cash,tokens=old.tokens;
  assert.equal(testGrantAvailable(old,date),true);
  assert.equal(applyTestGrant(old,date),true);store.save(old);
  const restored=loadGame(store.read(),date);
  assert.equal(restored.cash,cash+testGrant.cash);
  assert.equal(restored.tokens,tokens+testGrant.tokens);
  assert.equal(testGrantAvailable(restored,date),false);
  assert.equal(applyTestGrant(restored,date),false);
  assert.equal(restored.diary[0].filter(x=>x.type==='refund').length,1);
  assert.equal(restored.cash,cash+testGrant.cash);
});
test('invalid codes and expired grants fail without a credit',async()=>{
  assert.equal(await verifyTestCode('invalid',date),false);
  assert.equal(await verifyTestCode('1234-5678-90ab-cdef-1234-5678',date),false);
  const z=newGame(date);
  assert.equal(applyTestGrant(z,Date.parse('2027-01-16T00:00:00Z')),false);
});
