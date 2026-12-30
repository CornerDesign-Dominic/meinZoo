import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {checkHdSprite} from '../scripts/build-species.js';
const species=fileURLToPath(new URL('../species/',import.meta.url));
const dirs=readdirSync(species);
const atlases=dirs.flatMap(kind=>readdirSync(join(species,kind,'images')).filter(f=>/(^|-)animation\.webp$/.test(f)).map(f=>[kind,f]));
test('HD roster: 10 species, 62 genuine lossless atlases and 10 HD stand poses',()=>{
 assert.equal(dirs.length,10);assert.equal(atlases.length,62);
 for(const [kind,f] of [...atlases,...dirs.map(d=>[d,'pose-0.webp'])])checkHdSprite(readFileSync(join(species,kind,'images',f)),f,kind);
});
const decoder=['magick','convert'].find(cmd=>spawnSync(cmd,['-version']).status===0);
test('all 2480 HD frames are separate, nonempty, and have clear transparent corners',{skip:!decoder},()=>{
 for(const [kind,file] of atlases){
  const label=kind+'/'+file;
  const r=spawnSync(decoder,[join(species,kind,'images',file),'-depth','8','rgba:-'],{maxBuffer:6e6});
  assert.equal(r.status,0,label);assert.equal(r.stdout.length,768*1440*4,label);
  const hashes=new Set();
  for(let row=0;row<10;row++)for(let col=0;col<4;col++){
   let solid=0,clear=0;const digest=createHash('sha256');const a=(x,y)=>r.stdout[((row*144+y)*768+col*192+x)*4+3];
   for(let y=0;y<144;y++){
    const start=((row*144+y)*768+col*192)*4;
    digest.update(r.stdout.subarray(start,start+192*4));
    for(let x=0;x<192;x++){if(a(x,y)>=128)solid++;if(a(x,y)===0)clear++;}
   }
   assert.ok(solid>150&&clear>1000,label+' frame '+(row*4+col));
   for(const [x,y] of [[0,0],[191,0],[0,143],[191,143]])assert.ok(a(x,y)<=3,label+' corner '+(row*4+col));
   hashes.add(digest.digest('hex'));
  }
  assert.equal(hashes.size,40,label+' repeated frame');
 }
});
