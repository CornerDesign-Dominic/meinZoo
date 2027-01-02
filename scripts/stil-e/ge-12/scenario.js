// Exposed inside Playwright's intercepted test module only.
window.ge12 = {
  current(){return simulations.get('ibex').motion.animals},
  prepare(){
    const actors=this.current(), layout=habitatLayouts.ibex;
    function put(i,node,route,action,waiting,facing){
      if(!actors[i])return;
      let prior=node;
      for(const to of route){
        if(!layout.neighbors[prior].includes(to) && layout.places[to]?.access!==prior)throw Error(prior+' -> '+to);
        prior=to;
      }
      const [x,y]=layout.nodes[node];
      actors[i]={place:route.find(n=>layout.places[n]),x,y,node,route,action,waiting,pauseDuration:waiting+1,facing,walkRow:0,
        pose:1,walkDistance:0,juvenile:i>=2,excursions:1,playDelay:0,leg:null};
    }
    put(0,'climbFoot',['toe','lowerGrass','middleTop','middleLeftShelf','upperShelf','lookout'],'stand',1.8,-1);
    put(1,'middleRight',['center','middleLeft','leftRear','backLeft'],'stand',2,-1);
    put(2,'front',['rightFront','right','shelterTrail'],'lie',3,1);
    put(3,'middleLeft',['center','front','leftFront'],'stand',5,1);
    put(4,'middleRightShelf',['middleTop','lowerGrass','lowerLeft','lowTerrace'],'sleep',9,-1);
    restartAnimation();
  }
};
