import {habitatLayouts} from '../../habitat-layouts.js';
import {animalAnimationFrame, animalFrameFacing} from '../../animal-animation.js';
import {createHabitatMotion, habitatDepthScale} from '../../habitat-motion.js';
import {startBadgerPreview} from './preview-ui.js';
startBadgerPreview({
  layout:habitatLayouts.badger,createHabitatMotion,animalAnimationFrame,animalFrameFacing,habitatDepthScale,
  image:name=>new URL('../../species/badger/images/'+name+'.webp',import.meta.url).href
});
