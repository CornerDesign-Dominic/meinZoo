import {animations, habitatLayouts} from '../../habitat-layouts.js';
import {animalAnimationFrame, animalFrameFacing} from '../../animal-animation.js';
import {startIbexPreview} from './preview-ui.js';
const get = async name => (await fetch(new URL(name,import.meta.url))).json();
const layout=habitatLayouts.ibex=await get('habitat.json');
animations.ibex=await get('animation.json');
const {createHabitatMotion,habitatDepthScale}=await import('../../habitat-motion.js');
startIbexPreview({layout,createHabitatMotion,animalAnimationFrame,animalFrameFacing,habitatDepthScale,image:name=>new URL('images/'+name+'.webp',import.meta.url).href});
