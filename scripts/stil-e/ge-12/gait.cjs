// Orthographic four-beat walk. Lock the upper body to the new standing master.
// Hind and front legs on each side land one beat apart. Far legs lead by two.
module.exports=function walk(stand,age,pale,beat){
  const dst=Buffer.from(stand);
  const [cut,hind,front,stride]=[[57,27,54,6],[56,27,52,5],[59,32,51,4]][age];
  // Retain the tips of the belly fur between the upper legs.
  for(let y=cut;y<72;y++)for(let x=0;x<96;x++){
    if(y===cut && x>hind+9 && x<front-7)continue;
    dst.writeUInt32BE(0,(y*96+x)*4);
  }
  const palette=(pale?['62433b','996e5c','c49e83','e0bfa1','f8e6cb']:['392123','563125','75402b','995630','bd7641']).map(c=>Buffer.from(c+'ff','hex'));
  function stroke(x,y,u,v,r,color){
    const steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)*2));
    for(let i=0;i<=steps;i++){
      const cx=x+(u-x)*i/steps,cy=y+(v-y)*i/steps;
      for(let j=Math.floor(cy-r);j<=cy+r;j++)for(let k=Math.floor(cx-r);k<=cx+r;k++){
        if((k-cx)**2+(j-cy)**2<=r*r && j<69)palette[color].copy(dst,(j*96+k)*4);
      }
    }
  }
  for(const near of [false,true])for(const rear of [true,false]){
    const phase=(beat+(near?0:2)+(rear?0:3))%4;
    const dx=[stride,0,-stride,0][phase],lift=phase===3?(age===2?2:3):0;
    const root=(rear?hind:front)+(near?-2:2);
    const foot=root+dx,sole=68-lift;
    const joint=root+.52*dx+(rear?-2:1)+(phase===3?(rear?2:3):0);
    const knee=cut+Math.round((sole-cut)*.43);
    const width=age===2?2.1:2.55;
    for(const border of [true,false]){
      const inset=border?0:1,shade=border?0:near?3:2;
      stroke(root,cut-1,joint,knee,width-inset,shade);
      stroke(joint,knee,foot,sole-2,width-.35-inset,border?0:shade-1);
      stroke(foot,sole-1,foot+2,sole-1,1.52-inset,border?0:1);
    }
    if(near)stroke(root-1,cut-2,joint-1,knee-1,.8,4);
  }
  return dst;
};
