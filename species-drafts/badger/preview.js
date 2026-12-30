import {habitatLayouts, animations} from '../../habitat-layouts.js';
import {animalAnimationFrame, animalFrameFacing} from '../../animal-animation.js';
import {createHabitatMotion, habitatDepthScale, prepareHabitatLayout} from '../../habitat-motion.js';
import {startBadgerPreview} from './preview-ui.js';
const [layout,animation] = await Promise.all(['habitat','animation'].map(async name=>{
  const response=await fetch(new URL(name+'.json',import.meta.url));
  if(!response.ok)throw Error('Dachs '+name+' nicht verfügbar');
  return response.json();
}));
habitatLayouts.badger=prepareHabitatLayout(layout);
animations.badger=animation;
startBadgerPreview({
  layout,createHabitatMotion,animalAnimationFrame,animalFrameFacing,habitatDepthScale,
  image:name=>new URL('images/'+name+'.webp',import.meta.url).href
});
