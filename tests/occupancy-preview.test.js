import test from 'node:test';
import assert from 'node:assert/strict';
import { species,enclosurePlans } from '../species-data.js';
import { habitatLayouts } from '../habitat-layouts.js';
import { previewPopulation,previewAnimals,compensatedResidentWidth } from '../species-drafts/hd-preview/population.js';
import { newGame,lifeStage } from '../game.js';
test('All ten species have valid populations for single, pair, base and max',()=>{
  const zoo=newGame(0);
  for(const [id,kind] of Object.entries(species)){
    for(const [mode,count] of [['single',1],['pair',2],['start',enclosurePlans[id].min],['max',enclosurePlans[id].max]]){
      const animals=previewAnimals(id,mode);
      assert.equal(animals.length,count);
      assert.ok(count<=habitatLayouts[id].placeOrder.length);
      const adults=animals.filter(a=>lifeStage(zoo,a)!=='Jungtier');
      for(const sex of ['m','w']) assert.ok(adults.filter(a=>a.sex===sex).length<=kind.adultGroup[sex][1]);
    }
    assert.equal(previewPopulation(id,'variants').length,6);
  }
});
test('Changing habitat width leaves animal width unchanged',()=>{
  for(const id of Object.keys(species))for(const ratio of [.70,.85,1,1.15,1.25,1.5]){
    const base=habitatLayouts[id].residentWidth;
    assert.ok(Math.abs((700*ratio)*compensatedResidentWidth(base,ratio)/100-700*base/100)<1e-8);
  }
});
