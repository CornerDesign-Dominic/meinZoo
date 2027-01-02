// Exposed inside Playwright's intercepted test module only.
window.ge04 = {
  current(){return simulations.get('beaver').motion.animals},
  prepare(){
    const actors=this.current(), layout=habitatLayouts.beaver;
    function put(i,node,route,action,waiting,facing){
      if(!actors[i])return;
      let prior=node;
      for(const to of route){
        if(!layout.neighbors[prior].includes(to))throw Error(prior+' -> '+to);
        prior=to;
      }
      const [x,y]=layout.nodes[node];
      actors[i]={x,y,node,route,action,waiting,pauseDuration:waiting+1,facing,walkRow:0,
        pose:1,walkDistance:0,juvenile:i>=2,excursions:1,playDelay:0,leg:null};
    }
    put(0,'shore',['leftWaterAccess','waterWestLip','waterWestGate','waterSouth','waterMid',
      'waterDeep','waterMid','waterEast','waterEastGate','waterEastLip','rightWaterAccess','rightBank'],'stand',.4,1);
    put(1,'grassCenter',['middleLeft','leftBank','logGnaw','lodgeApproach'],'stand',1,-1);
    put(2,'frontLeft',['groomBank'],'stand',.4,1);
    put(3,'frontCenter',['midFront'],'sleep',4,1);
    put(4,'rightBank',['rightGrass','frontRight','frontCenter'],'lie',3,-1);
    restartAnimation();
  },
  snapshot(){
    return this.current().map((a,i)=>{
      const el=document.querySelectorAll('.pixel-beaver .pixel-resident')[i];
      return [a.node,a.swim?.depth??0,a.play?.kind||a.action,Number(el.dataset.animalFrame),!!el.dataset.swim,
        getComputedStyle(el.querySelector('.pixel-animal')).backgroundImage];
    });
  }
};
