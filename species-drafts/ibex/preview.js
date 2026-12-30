import {habitatLayouts} from '../../habitat-layouts.js';
import {animalAnimationFrame, animalFrameFacing} from '../../animal-animation.js';
import {createHabitatMotion,habitatDepthScale} from '../../habitat-motion.js';
import {startIbexPreview} from './preview-ui.js';
startIbexPreview({
  layout:habitatLayouts.ibex,createHabitatMotion,animalAnimationFrame,animalFrameFacing,habitatDepthScale,
  image:name=>new URL('../../species/ibex/images/'+name+'.webp',import.meta.url).href
});
