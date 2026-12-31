import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {animations, habitatLayouts} from '../habitat-layouts.js';
import {animalAnimationFrame, animalFrameFacing} from '../animal-animation.js';

const draft = new URL('../species/ibex/', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name,draft),'utf8'));
assert.deepEqual(habitatLayouts.ibex,read('habitat.json'));
assert.deepEqual(animations.ibex,read('animation.json'));
const {createHabitatMotion} = await import('../habitat-motion.js');
const layout = habitatLayouts.ibex;
const edgeKey = (x,y) => [x,y].sort().join(':');
const climbEdges = new Set(layout.climbEdges.map(e=>edgeKey(...e)));
const legal = new Set(layout.connections.map(e=>edgeKey(...e)));
const rng = seed => () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);

test('ibex places and all marked climb edges belong to the connected route graph',()=>{
  assert.equal(layout.placeOrder.length,5);
  assert.equal(new Set(layout.placeOrder).size,5);
  for (const [a,b] of layout.connections) assert.ok(layout.nodes[a] && layout.nodes[b] && a!==b);
  assert.ok([...climbEdges].every(edge=>legal.has(edge)));
  assert.equal(climbEdges.size,3);
  assert.ok(Object.values(layout.nodes).every(([x,y])=>x>=10&&x<=90&&y>=26&&y<layout.glassTop));
  assert.ok(layout.playNodes.every(n=>layout.nodes[n][1]>=60));
  for (const key of layout.placeOrder) {
    const {point,access,pose}=layout.places[key];
    assert.ok(layout.nodes[access]&&layout.pauses[pose]&&point[1]<layout.glassTop);
  }
  const seen=new Set([Object.keys(layout.nodes)[0]]);
  for (const n of seen) for (const [x,y] of layout.connections) {
    if(n===x)seen.add(y);if(n===y)seen.add(x);
  }
  assert.equal(seen.size,Object.keys(layout.nodes).length);
});

test('six atlas files have valid WebP headers and 768x1440 tile dimensions',()=>{
  for (const variant of ['', 'ibex-w-', 'ibex-cub-']) for(const coat of ['', 'albino-']) {
    const b=readFileSync(new URL('images/'+variant+coat+'animation.webp',draft));
    assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
    assert.equal(b.readUInt32LE(4)+8,b.length);
    // Lossless WebP VP8L header (possibly preceded by an extended WebP chunk).
    let i=12, dims;
    while(i+8<=b.length) {
      const tag=b.toString('ascii',i,i+4), n=b.readUInt32LE(i+4);
      if(tag==='VP8X')dims=[1+b.readUIntLE(i+12,3),1+b.readUIntLE(i+15,3)];
      if(tag==='VP8L') {
        assert.equal(b[i+8],0x2f);
        const bits=b.readUInt32LE(i+9);dims=[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];
      }
      i+=8+n+(n%2);
    }
    assert.deepEqual(dims,[768,1440]);
  }
});

test('five residents use only legal paths, climb all three steps in both directions, and never cross glass',()=>{
  const climbed=new Set();
  const poses=new Set();
  for(let seed=1;seed<=20;seed++) {
    const motion=createHabitatMotion('ibex',5,rng(seed));
    motion.animals[2].juvenile=true;
    for(let i=0;i<18000;i++){
      motion.update(.1);
      for(const animal of motion.animals) {
        assert.ok(Number.isFinite(animal.x)&&Number.isFinite(animal.y)&&Number.isFinite(animal.lift??0));
        assert.ok(animal.x>=8&&animal.x<=92&&animal.y>=25&&animal.y<layout.glassTop);
        const frame=animalAnimationFrame('ibex',animal);
        assert.ok(Number.isInteger(frame)&&frame>=0&&frame<40);poses.add(frame);
        assert.ok([-1,1].includes(animalFrameFacing(frame,animal.facing)));
        if(animal.leg?.climbing) {
          assert.ok(climbEdges.has(edgeKey(animal.node,animal.leg.end)));
          climbed.add(animal.node+'>'+animal.leg.end);
          assert.ok(animal.leg.driftX===0&&animal.leg.driftY===0);
          assert.ok(animal.lift>=0&&animal.lift<=1.81);
        }
        if(animal.leg&&!layout.places[animal.node]&&!layout.places[animal.leg.end])
          assert.ok(legal.has(edgeKey(animal.node,animal.leg.end)));
      }
    }
  }
  for(const [a,b] of layout.climbEdges){assert.ok(climbed.has(a+'>'+b));assert.ok(climbed.has(b+'>'+a))}
  assert.ok(poses.has(28));assert.ok(poses.has(24));assert.ok(poses.has(21));assert.ok(poses.has(27));
});

test('climbing uses crouch, leap and land frames independent of gait',()=>{
  assert.equal(animalAnimationFrame('ibex',{climb:.05,pose:0}),24);
  assert.equal(animalAnimationFrame('ibex',{climb:.5,pose:0}),28);
  assert.equal(animalAnimationFrame('ibex',{climb:.95,pose:0}),20);
});

test('previous registered species never climb and retain valid frames',()=>{
  for(const kind of ['wombat','bear']){
    const motion=createHabitatMotion(kind,3,rng(211));
    for(let i=0;i<6000;i++){
      motion.update(.1);
      for(const a of motion.animals){
        assert.ok(!a.leg?.climbing&&a.climb==null);
        const f=animalAnimationFrame(kind,a);
        assert.ok(Number.isInteger(f)&&f>=0&&f<40);
      }
    }
  }
});

test('ibex jump is brief with stationary crouch and landing, and the normal gait is faster',()=>{
  const move=createHabitatMotion('ibex',5,rng(274));
  let airborne=0,preparation=0,landing=0,play=0;
  move.animals[2].juvenile=true;
  for(let i=0;i<30000;i++){
    move.update(.025);
    for(const a of move.animals){
      const leg=a.leg;
      if(a.play?.kind==='pounce'){
        assert.equal(a.play.duration,.64);play++;
      }
      if(!leg?.climbing)continue;
      assert.ok(leg.duration>=.52&&leg.duration<=.95);
      if(leg.progress<.16){assert.equal(a.x,leg.x);assert.equal(a.y,leg.y);assert.equal(a.lift,0);preparation++;}
      else if(leg.progress>=.85){assert.ok(Math.abs(a.x-leg.toX)<1e-8);assert.ok(Math.abs(a.y-leg.toY)<1e-8);assert.ok(a.lift<1e-8);landing++;}
      else{assert.ok(a.lift>0&&a.lift<=1.8);airborne++;}
    }
  }
  assert.ok(preparation>0&&airborne>0&&landing>0&&play>0);
  assert.deepEqual(layout.speed,[7.4,11]);
  assert.equal(layout.residentWidth,16.5);
  assert.equal(animations.ibex.femaleScale,.9);
  assert.ok(animations.ibex.juvenileScale>.64&&animations.ibex.juvenileScale<1);
});

test('first two ibex stand in the visible meadow; rendering aligns original art to path',()=>{
  const motion=createHabitatMotion('ibex',2,rng(8));
  for (const a of motion.animals) {
    assert.equal(a.action,'stand');assert.equal(a.pose,1);assert.ok(a.y>=70&&a.y<=75);
  }
  const css=readFileSync(new URL('../species.css',import.meta.url),'utf8');
  assert.match(css,/\.pixel-panel\.pixel-ibex \s*\.pixel-habitat\{transform:translateY\(1\.71875%\)\}/);
  assert.match(css,/data-habitat-kind="ibex"\] \.pixel-animal\{/);
  assert.match(css,/data-habitat-kind="ibex"\] \.pixel-animal\{\s*filter:none;\s*image-rendering:pixelated;/);
  assert.doesNotMatch(css.match(/data-habitat-kind="ibex"\] \.pixel-animal\{[^}]+\}/)?.[0]??'',/drop-shadow|blur\(/);
});

// Validate decoded alpha, not just the WebP container. ImageMagick is an
// optional QA dependency; this test detects any rectangular alpha haze.
const decoder=['magick','convert'].find(cmd=>spawnSync(cmd,['-version']).status===0);
test('all 240 ibex frames have clear background alpha outside their silhouettes', {skip:!decoder},()=>{
  for (const variant of ['', 'ibex-w-', 'ibex-cub-']) for(const coat of ['', 'albino-']) {
    const file=fileURLToPath(new URL('images/'+variant+coat+'animation.webp',draft));
    const {status,stdout,stderr}=spawnSync(decoder,[file,'-sample','384x720!','-alpha','extract','-depth','8','gray:-'],{maxBuffer:400000});
    assert.equal(status,0,stderr.toString());assert.equal(stdout.length,384*720);
    for(let row=0;row<10;row++)for(let col=0;col<4;col++){
      const alpha=(x,y)=>stdout[(row*72+y)*384+col*96+x];
      let haze=0,body=0;
      for(let y=0;y<72;y++)for(let x=0;x<96;x++){
        const a=alpha(x,y);
        if(a>=128){body++;continue;}
        if(!a)continue;
        let edge=false;
        for(let dy=-2;dy<=2&&!edge;dy++)for(let dx=-2;dx<=2;dx++){
          if(dx*dx+dy*dy>=9||x+dx<0||x+dx>=96||y+dy<0||y+dy>=72)continue;
          if(alpha(x+dx,y+dy)>=128){edge=true;break;}
        }
        if(!edge)haze++;
      }
      assert.ok(body>=(variant==='ibex-cub-'?450:500),'missing or damaged silhouette '+file+' frame '+(row*4+col));
      assert.ok(haze<=2,'background alpha haze '+file+' frame '+(row*4+col)+': '+haze+' pixels');
    }
  }
});

test('actual visitor and ibex silhouettes fit the approved mobile scale model', {skip:!decoder},()=>{
  const visibleHeight=(url,width,height)=>{
    const {status,stdout,stderr}=spawnSync(decoder,[fileURLToPath(url),'-crop',width+'x'+height+'+0+0','+repage','-alpha','extract','-depth','8','gray:-']);
    assert.equal(status,0,stderr.toString());assert.equal(stdout.length,width*height);
    let top=height,bottom=-1;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(stdout[y*width+x]>=128){top=Math.min(top,y);bottom=y;}
    return bottom-top+1;
  };
  const adult=visibleHeight(new URL('../assets/pixel-visitor-man-green.webp',import.meta.url),56,80);
  const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
  assert.match(css,/--human-height:clamp\(48px,11dvh,120px\)/);
  assert.match(css,/--path-height:18%/);
  assert.match(css,/\.pixel-panel\{[^}]*aspect-ratio:calc\(var\(--habitat-base-aspect, 1\.17\) \* var\(--habitat-scale, 1\)\)/);
  const depth=.82+(72-48)*.0045;
  for(const coat of ['', 'albino-'])for(const [prefix,factor,min,max] of [
    ['',1,.75,.88],['ibex-w-',animations.ibex.femaleScale,.58,.72],['ibex-cub-',animations.ibex.juvenileScale,.40,.52]
  ]){
    const height=visibleHeight(new URL('images/'+prefix+coat+'animation.webp',draft),192,144);
    for(const viewportHeight of [667,844,932]){
      // Approximate 121px header/navigation and one common meadow depth.
      const panelWidth=(viewportHeight-121)*.82*1.17;
      const visitorHeight=Math.min(120,Math.max(48,.11*viewportHeight))*adult/80;
      const animalHeight=panelWidth*layout.residentWidth/100*depth*factor*1.10*height/192;
      const ratio=animalHeight/visitorHeight;
      assert.ok(ratio>=min&&ratio<=max,prefix+coat+' visible ratio '+ratio+' at '+viewportHeight);
    }
  }
});
