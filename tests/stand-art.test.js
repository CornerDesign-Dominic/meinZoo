import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { newGame, buildStand, concessions } from '../game.js';
import { pixelWalkway, standScene } from '../pixel-zoo.js';
import { standPage, gastronomyBuildPage, standDesignView } from '../gastronomy-page.js';
import { standImage } from '../zoo-view.js';

test('All six stands use the correct artwork in the zoo, office and PWA cache',()=>{
  const read=file=>readFileSync(new URL('../'+file,import.meta.url));
  const cached=runInNewContext(read('sw.js').toString()+'\nfiles',{self:{addEventListener(){}}});
  assert.ok(!cached.some(path=>path.includes('merch')));
  assert.deepEqual(Object.keys(concessions),['drinks','food']);
  const paths=new Set();
  for(const kind of Object.keys(concessions)){
    const zoo=newGame(0);
    buildStand(zoo,kind);
    const item=zoo.stands[0];
    for(let level=1;level<=3;level++){
      item.level=level;
      const path=standImage(item);
      paths.add(path);
      assert.ok(cached.includes(path));
      const bytes=read(path);
      assert.equal(bytes.toString('ascii',8,12),'WEBP');
      assert.ok(bytes.includes(Buffer.from('ALPH'))||bytes.includes(Buffer.from('VP8L')));
      const walk=pixelWalkway(zoo,[{item,kind:'stand',name:'Test',residents:[]}]);
      for(const html of [walk,standScene(item),standPage(zoo,item),gastronomyBuildPage(zoo),standDesignView(item)]){
        assert.ok(html.includes(path));
        assert.doesNotMatch(html,/undefined|NaN|automat\b|stand-european/);
      }
      assert.ok(walk.includes('data-stand-level="'+level+'"'));
      assert.ok(walk.includes('--stand-width:'+(20+10*level)));
      assert.ok(standPage(zoo,item).includes('5 s pro Gruppe'));
    }
  }
  assert.equal(paths.size,6);
});
