import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {animations,habitatLayouts} from '../habitat-layouts.js';
import {animalAnimationFrame,animalFrameFacing} from '../animal-animation.js';
import {createHabitatMotion,habitatDepthScale} from '../habitat-motion.js';
import {newGame,DAY,species,enclosurePlans,releaseTokens,releaseCost} from '../game.js';
import {pixelScene,pixelPortrait} from '../pixel-zoo.js';
import {speciesImage} from '../species-images.js';

const kind='bear', layout=habitatLayouts[kind], cfg=animations[kind];
const base=new URL('../species/bear/',import.meta.url);
const atlasNames=['animation','albino-animation','bear-w-animation','bear-w-albino-animation','bear-cub-animation','bear-cub-albino-animation'];
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function asset(name){ return fileURLToPath(new URL('images/'+name+'.webp',base)); }
test('bear art refresh changes no species or enclosure game balance and uses separate body variants',()=>{
  const bear=species[kind];assert.equal(bear.price,270);assert.equal(bear.reproduction.base,7);
  assert.deepEqual(bear.reproduction.litter,[2,3]);assert.equal(enclosurePlans.bear.basePrice,25000);
  assert.equal(enclosurePlans.bear.max,6);assert.deepEqual(bear.adultGroup,{m:[1,1],w:[1,2]});
  assert.equal(releaseTokens('bear','Jungtier'),40);assert.equal(releaseCost('bear','Erwachsen'),1400);
  assert.equal(layout.residentWidth,16.5);assert.equal(cfg.female,'bear-w');assert.equal(cfg.juvenile,'bear-cub');
  assert.equal(cfg.femaleScale,.88);assert.equal(cfg.juvenileScale,.64);
  assert.equal(cfg.extendedPoses,true);assert.equal(cfg.stride,6.3);
  assert.equal(layout.placeOrder.length,6);assert.equal(new Set(layout.placeOrder).size,6);
  assert.equal(Object.keys(layout.nodeActions).length,2);
});
test('all six atlas files are distinct lossless 768×1440 WebP images',()=>{
  const hashes=new Set();
  for(const name of atlasNames){
    const b=readFileSync(asset(name));assert.equal(b.toString('ascii',0,4),'RIFF');
    assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.readUInt32LE(4)+8,b.length);
    let dimensions,lossless=false;
    for(let i=12;i+8<=b.length;){
      const tag=b.toString('ascii',i,i+4),n=b.readUInt32LE(i+4);
      if(tag==='VP8X')dimensions=[1+b.readUIntLE(i+12,3),1+b.readUIntLE(i+15,3)];
      if(tag==='VP8L'){
        lossless=true;assert.equal(b[i+8],0x2f);const bits=b.readUInt32LE(i+9);
        dimensions=[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];
      }
      i+=8+n+(n%2);
    }
    assert.ok(lossless);assert.deepEqual(dimensions,[768,1440]);hashes.add(createHash('sha256').update(b).digest('hex'));
  }
  assert.equal(hashes.size,6);
});
const decoder=['magick','convert'].find(cmd=>spawnSync(cmd,['-version']).status===0);
test('all 240 frames have isolated alpha, intact ground anchors, five real four-step cycles and consistent body scale',{skip:!decoder},()=>{
  const sizes={};
  for(const name of atlasNames){
    const b=spawnSync(decoder,[asset(name),'-sample','384x720!','-depth','8','rgba:-'],{maxBuffer:2e6});
    assert.equal(b.status,0,b.stderr.toString());assert.equal(b.stdout.length,384*720*4);
    const frames=[];
    for(let i=0;i<40;i++){
      const row=Math.floor(i/4),col=i%4;
      const at=(x,y)=>(384*(row*72+y)+col*96+x)*4;
      const alpha=(x,y)=>b.stdout[at(x,y)+3];
      let count=0,x1=96,x2=-1,y1=72,y2=-1,brightness=0,haze=0;const digest=createHash('sha256');
      for(let y=0;y<72;y++)for(let x=0;x<96;x++){
        const a=alpha(x,y);
        if(a){digest.update(b.stdout.subarray(at(x,y),at(x,y)+4));}
        else digest.update(Buffer.alloc(4));
        if(a>=128){
          count++;x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);
          brightness+=.2126*b.stdout[at(x,y)]+.7152*b.stdout[at(x,y)+1]+.0722*b.stdout[at(x,y)+2];
        }else if(a){
          let edge=false;
          for(let dy=-2;dy<=2&&!edge;dy++)for(let dx=-2;dx<=2;dx++)
            if(dx*dx+dy*dy<=5&&x+dx>=0&&x+dx<96&&y+dy>=0&&y+dy<72&&alpha(x+dx,y+dy)>=128){edge=true;break;}
          if(!edge)haze++;
        }
      }
      assert.ok(count>400,name+' '+i+' sprite area '+count);
      assert.ok(x1>=2&&x2<=93&&y1>=1&&y2>=66&&y2<=70,name+' '+i+' bounds '+[x1,x2,y1,y2]);
      assert.ok(haze<=4,name+' '+i+' alpha haze '+haze);
      frames.push({w:x2-x1+1,h:y2-y1+1,brightness:brightness/count,hash:digest.digest('hex')});
    }
    for(let row=0;row<5;row++){
      const f=frames.slice(4*row,4*row+4);
      assert.equal(new Set(f.map(a=>a.hash)).size,4,name+' row '+row+' repeated frame');
      assert.ok(Math.max(...f.map(a=>a.h))-Math.min(...f.map(a=>a.h))<=7,name+' gait height fluctuation');
      assert.ok(Math.max(...f.map(a=>a.w))-Math.min(...f.map(a=>a.w))<=10,name+' gait width fluctuation');
    }
    sizes[name]=frames;
  }
  // Same coat-independent scale; separate age and sex factors in the runtime.
  for(const prefix of ['', 'bear-w-', 'bear-cub-']){
    const normal=sizes[prefix+'animation'],albino=sizes[prefix+'albino-animation'];
    const mean=(frames,k)=>frames.slice(0,4).reduce((sum,f)=>sum+f[k],0)/4;
    assert.ok(Math.abs(mean(normal,'w')-mean(albino,'w'))<=4,prefix+' coat width mismatch');
    assert.ok(Math.abs(mean(normal,'h')-mean(albino,'h'))<=8,prefix+' coat height mismatch');
    assert.ok(mean(albino,'brightness')>mean(normal,'brightness')+24,prefix+' Albino contrast');
  }
  // Conservative phone size model with the shared visitor reference.
  const visitor=92, scale=720*layout.residentWidth/100*habitatDepthScale(75);
  const widths=atlasNames.map(name=>sizes[name][0].w/96*scale*(name.includes('cub')?cfg.juvenileScale:name.includes('-w-')?cfg.femaleScale:1));
  assert.ok(widths[0]/visitor>=.95&&widths[0]/visitor<=1.25);
  assert.ok(widths[2]<widths[0]*.93&&widths[4]<widths[0]*.72);
});
test('all six resident graphics and portrait routes resolve, adult/juvenile scale independent of coat',()=>{
  const zoo=newGame(0);
  for(const sex of ['m','w'])for(const albino of [false,true])for(const born of [-DAY,-7*DAY,-25*DAY]){
    const a={id:1,name:'Testbär',kind,sex,albino,born,genes:{life:50,size:50,charisma:50,fertility:50}};
    const young=born===-DAY;const prefix=young?'bear-cub-':sex==='w'?'bear-w-':'';
    const scale=young?.64:sex==='w'?.88:1;
    const html=pixelScene(kind,[a],zoo,true,true);
    assert.ok(html.includes(speciesImage(kind,prefix+(albino?'albino-':'')+'animation')));
    assert.ok(html.includes('--age-scale:'+scale+';'));assert.ok(html.includes('--resident-width:16.5%'));
    assert.match(html,/data-open="animal"/);assert.match(html,/data-atlas=/);
    const pictures=pixelPortrait(zoo,a);
    for(const [url] of (html+pictures).matchAll(/\.\/species\/[^"')]+/g))assert.ok(existsSync(new URL('../'+url,import.meta.url)),url);
  }
});
test('fully occupied bear habitat uses legal routes, six distinct resting places, stable sniffing and cub play',()=>{
  const actions=new Set(),walkRows=new Set(),actionFrames=new Set();let play=0;
  const edge=(a,b)=>[a,b].sort().join(':');const edges=new Set(layout.connections.map(([a,b])=>edge(a,b)));
  for(let seed=1;seed<=12;seed++){
    const m=createHabitatMotion(kind,6,rng(seed));m.animals[3].juvenile=m.animals[4].juvenile=m.animals[5].juvenile=true;
    for(let i=0;i<12000;i++){
      m.update(.1);
      const booked=m.animals.filter(a=>a.place).map(a=>a.place);
      assert.equal(booked.length,new Set(booked).size);
      for(const a of m.animals){
        assert.ok(Number.isFinite(a.x)&&Number.isFinite(a.y));
        assert.ok(a.x>=12&&a.x<=90&&a.y>=61&&a.y<layout.glassTop);
        assert.ok(!a.leg?.climbing&&a.climb==null);assert.ok(a.lift===undefined||a.lift<=2.5);
        const frame=animalAnimationFrame(kind,a);
        assert.ok(Number.isInteger(frame)&&frame>=0&&frame<40);assert.ok([-1,1].includes(animalFrameFacing(frame,a.facing)));
        if(a.leg&&!layout.places[a.node]&&!layout.places[a.leg.end])assert.ok(edges.has(edge(a.node,a.leg.end)));
        if(a.pose===0&&!a.play)walkRows.add(Math.floor(frame/4));
        if(a.play)play++;
        if(a.waiting>0){actions.add(a.action);if(a.action==='sniff'){actionFrames.add(frame);assert.ok(!a.leg)}}
      }
    }
  }
  for(const k of ['stand','sit','lie','sleep','sniff'])assert.ok(actions.has(k),k);
  assert.ok(actionFrames.has(21)&&actionFrames.has(30));assert.ok(play>0);assert.equal(walkRows.size,5);
});
