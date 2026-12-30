import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const here=new URL('./',import.meta.url),root=new URL('../../',here);
const read=(name,base=here)=>readFileSync(new URL(name,base),'utf8');
const strip=s=>s.replace(/^import .*?;\s*$/gm,'').replace(/^export /gm,'');
const source=new URL('species/badger/',root);
const layout=JSON.parse(read('habitat.json',source)),animation=JSON.parse(read('animation.json',source));
const images=Object.fromEntries(['habitat','animation','albino-animation','badger-w-animation','badger-w-albino-animation','badger-cub-animation','badger-cub-albino-animation'].map(name=>[name,'data:image/webp;base64,'+readFileSync(new URL('images/'+name+'.webp',source)).toString('base64')]));
const runtime=[
  'const habitatLayouts={badger:'+JSON.stringify(layout)+'};',
  'const animations={badger:'+JSON.stringify(animation)+'};',
  strip(read('animal-animation.js',root)),
  strip(read('habitat-motion.js',root).split('\nlet frame;')[0]),
  strip(read('preview-ui.js')),
  'const imageData='+JSON.stringify(images)+';',
  'startBadgerPreview({layout:habitatLayouts.badger,createHabitatMotion,animalAnimationFrame,animalFrameFacing,habitatDepthScale,image:name=>imageData[name]});'
].join('\n');
const html=read('preview.html').replace('<script type="module" src="preview.js"></script>','<script>'+runtime+'</script>');
if(!html.includes('startBadgerPreview({layout:habitatLayouts.badger'))throw Error('preview script not inserted');
const file=process.argv[2]??fileURLToPath(new URL('Dachs_Bewegungsvorschau.html',here));
writeFileSync(file,html);
console.log(file);
