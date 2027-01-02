import {fenceOffset} from "../../../visitor-motion.js";
import {newGame,loadGame,species,enclosurePlans,buildStand,DAY,advance} from '../../../game.js';
import {skipTutorial} from '../../../tutorial.js';

let seed=216;
Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
const kind='ibex', {area,fence,min,max}=enclosurePlans[kind];
const full=process.argv[2]==='5';
const initial=newGame(0);
initial.cash=20000;
const pen=initial.nextId++;
initial.pens.push({id:pen,globalId:'pen_'+pen,kind,area,fence,capacity:full?max:min,breedingPaused:true});
for(const [i,sex] of [...(full?'mwmww':'m')].entries()){
  const id=initial.nextId++;
  initial.animals.push({id,globalId:'an_'+id,kind,pen,sex,name:['Bruno','Alma','Fips','Lumi','Mira'][i],
    born:i<2?-species[kind].adult[sex]*DAY:0,
    genes:{longevity:90,fertility:90,charisma:90,size:90},albino:false});
}
buildStand(initial,'drinks');
const stand=initial.stands[0];
stand.level=2;
initial.zooPlacement={order:[pen,stand.id],groups:[]};
const z=loadGame(initial,0);
skipTutorial(z);
for(let i=0;i<3600;i++){
  advance(z,1000);
  if(z.gate.groups.some(g=>g.size===3 && g.cursor===1 && g.stops?.[pen] && Math.abs(fenceOffset(g,pen,1))<.12))break;
}
console.log(JSON.stringify(z));
