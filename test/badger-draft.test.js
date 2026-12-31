import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {animations,habitatLayouts} from '../habitat-layouts.js';
import {animalAnimationFrame,animalFrameFacing} from '../animal-animation.js';
import {createHabitatMotion,prepareHabitatLayout,habitatDepthScale} from '../habitat-motion.js';
const draft=new URL('../species/badger/',import.meta.url);
const read=name=>JSON.parse(readFileSync(new URL(name,draft),'utf8'));
const layout=habitatLayouts.badger;
const {neighbors,...registeredLayout}=layout;
assert.deepEqual(registeredLayout,read('habitat.json'));
assert.deepEqual(animations.badger,read('animation.json'));
const atlasNames=['animation','albino-animation','badger-w-animation','badger-w-albino-animation','badger-cub-animation','badger-cub-albino-animation'];
const edge=(a,b)=>[a,b].sort().join(':');
const edges=new Set(layout.connections.map(([a,b])=>edge(a,b)));
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
test('all paths connected; five resting places, two dig sites and one sniff site are distinct and in visible clearing',()=>{
  assert.equal(layout.placeOrder.length,5);
  assert.equal(new Set(layout.placeOrder).size,5);
  assert.equal(Object.values(layout.nodeActions).filter(a=>a.action==='dig').length,2);
  assert.equal(Object.values(layout.nodeActions).filter(a=>a.action==='sniff').length,1);
  const seen=new Set([Object.keys(layout.nodes)[0]]);
  for(const node of seen)for(const next of layout.neighbors[node])seen.add(next);
  assert.equal(seen.size,Object.keys(layout.nodes).length);
  for(const p of Object.values(layout.places))assert.ok(layout.nodes[p.access]&&p.point[1]<layout.glassTop);
  for(const p of [...Object.values(layout.nodes),...Object.values(layout.places).map(p=>p.point)])
    assert.ok(p[0]>=12&&p[0]<=88&&p[1]>=55&&p[1]<layout.glassTop-3);
});
test('all six 40-frame atlases are valid 768x1440 WebP',()=>{
  for(const name of atlasNames){
    const b=readFileSync(new URL('images/'+name+'.webp',draft));
    assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
    assert.equal(b.readUInt32LE(4)+8,b.length);
    let i=12,dims;
    while(i+8<=b.length){
      const tag=b.toString('ascii',i,i+4),n=b.readUInt32LE(i+4);
      if(tag==='VP8X')dims=[1+b.readUIntLE(i+12,3),1+b.readUIntLE(i+15,3)];
      if(tag==='VP8L'){assert.equal(b[i+8],0x2f);const bits=b.readUInt32LE(i+9);dims=[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)]}
      i+=8+n+(n%2);
    }
    assert.deepEqual(dims,[768,1440]);
  }
});
test('five animals walk, rest, sniff, dig and juveniles play without climbing over glass or double-booking a rest place',()=>{
  const actions=new Set(),dug=new Set(),frames=new Set(),walkRows=new Set();let visits=0,play=0;
  for(let seed=1;seed<=16;seed++){
    const m=createHabitatMotion('badger',5,rng(seed));
    m.animals[3].juvenile=m.animals[4].juvenile=true;
    for(let i=0;i<12000;i++){
      m.update(.1);
      const booked=m.animals.filter(a=>a.place).map(a=>a.place);
      assert.equal(booked.length,new Set(booked).size);
      for(const a of m.animals){
        assert.ok(Number.isFinite(a.x)&&Number.isFinite(a.y));
        assert.ok(a.x>=9&&a.x<=91&&a.y>=54&&a.y<layout.glassTop);
        assert.ok(!a.leg?.climbing&&a.climb==null&&!a.lift);
        const frame=animalAnimationFrame('badger',a);
        assert.ok(Number.isInteger(frame)&&frame>=0&&frame<40);frames.add(frame);
        assert.ok([-1,1].includes(animalFrameFacing(frame,a.facing)));
        if(a.leg&&!layout.places[a.node]&&!layout.places[a.leg.end])assert.ok(edges.has(edge(a.node,a.leg.end)));
        if(a.pose===0)walkRows.add(Math.floor(frame/4));
        if(a.play)play++;
        if(a.waiting>0){
          actions.add(a.action);
          if(a.action==='dig'){
            assert.equal(layout.nodeActions[a.node]?.action,'dig');
            assert.deepEqual([a.x,a.y],layout.nodes[a.node]);dug.add(a.node);
          }
          if(layout.places[a.node])visits++;
        }
      }
      const occupied=m.animals.filter(a=>a.waiting>0&&a.action==='dig').map(a=>a.node);
      assert.equal(occupied.length,new Set(occupied).size);
    }
  }
  assert.equal(dug.size,2);assert.ok(play>0&&visits>0);
  for(const a of ['stand','lie','sleep','sniff','dig'])assert.ok(actions.has(a),a);
  for(const f of [21,30,22,28,31,25,27])assert.ok(frames.has(f),'frame '+f);
  assert.equal(walkRows.size,5);
  assert.ok(!frames.has(29),"no alternating breathing frame");
});
test('forced digging shows three alternating paw frames without moving position and then resumes the route',()=>{
  const m=createHabitatMotion('badger',1,()=>.2),a=m.animals[0];
  Object.assign(a,{x:30,y:57.5,node:'denApproach',place:null,lastPlace:null,waiting:0,route:['digSett','backCenter'],leg:null,walkDistance:0,pose:0,excursions:1});
  const frames=new Set();let continued=false;
  for(let i=0;i<1000;i++){
    m.update(.02);
    if(a.waiting>0&&a.action==='dig'){
      frames.add(animalAnimationFrame('badger',a));
      assert.deepEqual([a.x,a.y],layout.nodes.digSett);
      assert.ok(a.waiting<=5.5);
    }
    if(a.leg?.end==='backCenter'){continued=true;break}
  }
  for(const f of [22,28,31])assert.ok(frames.has(f));
  assert.ok(continued);
});
const decoder=['magick','convert'].find(cmd=>spawnSync(cmd,['-version']).status===0);
test('decoded 240 frames contain colored art, clean edges, consistent ground anchors and sensible relative proportions',{skip:!decoder},()=>{
  const widths={};
  for(const name of atlasNames){
    const file=fileURLToPath(new URL('images/'+name+'.webp',draft));
    const {status,stdout,stderr}=spawnSync(decoder,[file,'-sample','384x720!','-depth','8','rgba:-'],{maxBuffer:2e6});
    assert.equal(status,0,stderr.toString());assert.equal(stdout.length,384*720*4);
    widths[name]=[];
    for(let r=0;r<10;r++)for(let c=0;c<4;c++){
      const index=(x,y)=>((r*72+y)*384+c*96+x)*4;
      const alpha=(x,y)=>stdout[index(x,y)+3];
      let body=0,haze=0,luma=0,left=96,right=-1,top=72,bottom=-1;
      for(let y=0;y<72;y++)for(let x=0;x<96;x++){
        const a=alpha(x,y);
        if(a>=128){body++;luma+=stdout[index(x,y)]+stdout[index(x,y)+1]+stdout[index(x,y)+2];left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);continue;}
        if(!a)continue;
        let edge=false;
        for(let dy=-2;dy<=2&&!edge;dy++)for(let dx=-2;dx<=2;dx++){
          if(dx*dx+dy*dy>=9||x+dx<0||x+dx>=96||y+dy<0||y+dy>=72)continue;
          if(alpha(x+dx,y+dy)>=128){edge=true;break;}
        }
        if(!edge)haze++;
      }
      assert.ok(body>=300,name+' frame '+(r*4+c)+' body '+body);
      assert.ok(luma/body/3>55,name+' frame '+(r*4+c)+' missing colored artwork');
      assert.ok(haze<=8,name+' frame '+(r*4+c)+' alpha haze '+haze);
      assert.ok(bottom>=66&&bottom<=70&&left>=1&&right<=94,name+' frame '+(r*4+c)+' anchor or crop');
      if(r===0)widths[name].push(right-left+1);
    }
  }
  const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
  for(const [normal,albino] of [['animation','albino-animation'],['badger-w-animation','badger-w-albino-animation'],['badger-cub-animation','badger-cub-albino-animation']]){
    assert.ok(Math.abs(mean(widths[normal])-mean(widths[albino]))<3);
  }
  assert.ok(mean(widths['badger-cub-animation'])<mean(widths['badger-w-animation']));
  // Neutral 75 cm body length, visitor model 1.75 m: 0.43 target.
  for(const height of [667,844,932]){
    const panelWidth=(height-121)*.82*1.17;
    const visitorHeight=Math.min(120,Math.max(48,.11*height))*.99;
    const animalWidth=panelWidth*layout.residentWidth/100*habitatDepthScale(72)*1.10*mean(widths.animation)/96;
    assert.ok(animalWidth/visitorHeight>=.36&&animalWidth/visitorHeight<=.49,'visitor ratio '+animalWidth/visitorHeight);
  }
});
