import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {decodeZoo,buttonCommand} from '../cloud-client.js';
import {validate} from '../server/actions.js';
import {createPlayerZoo} from '../server/engine.js';
import {buy,buildEnclosure} from '../game.js';

test('cloud responses work as plain JSON and gzip on mobile clients',async()=>{
  const z=createPlayerZoo('guest');
  const raw=JSON.stringify(z);
  assert.deepEqual(await decodeZoo(raw),JSON.parse(raw));
  assert.deepEqual(await decodeZoo(null,gzipSync(raw).toString('base64')),JSON.parse(raw));
  await assert.rejects(decodeZoo(null,'YmFk'));
});

test('touch actions reference global IDs and never forward price or balance',()=>{
  const z=createPlayerZoo('guest');
  buy(z,'ibex','m');buildEnclosure(z,1);
  buy(z,'ibex','w');
  for(const data of [{action:'place',id:'3',penId:'2'},{action:'buy',kind:'ibex',sex:'w'},
    {action:'breeding-automation',id:'2',setting:'breedingPaused'}]){
    const [action,args]=buttonCommand(z,{...data,cash:9000,price:0});
    validate({requestId:'test',zooId:z.zooId,revision:0,action,args});
    assert.equal(args.price,undefined);
    assert.equal(args.cash,undefined);
    if(action==='assign')assert.deepEqual(args,{animalId:z.animals[1].globalId,penId:z.pens[0].globalId});
  }
  assert.equal(buttonCommand(z,{action:'test-cash'}),null);
});
