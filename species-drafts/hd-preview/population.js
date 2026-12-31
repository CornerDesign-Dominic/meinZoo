import { species, enclosurePlans } from '../../species-data.js';
import { DAY } from '../../game.js';

export const variants = [
  ['Männchen','m',false,false],['Weibchen','w',false,false],['Jungtier','w',true,false],
  ['Männchen · Albino','m',false,true],['Weibchen · Albino','w',false,true],['Jungtier · Albino','w',true,true],
];

export function previewPopulation(kind,mode) {
  const plan=enclosurePlans[kind],group=species[kind].adultGroup;
  if(mode==='variants')return variants;
  const count=({single:1,pair:2,start:plan.min,max:plan.max})[mode];
  if(!Number.isInteger(count))throw new Error('Unbekannte Belegung');
  const result=[['Männchen','m',false,false]];
  if(count>1)result.push(['Weibchen','w',false,false]);
  if(count>2&&group.w[1]>=2)result.push(['Weibchen 2','w',false,false]);
  while(result.length<count) {
    const n=result.filter(v=>v[2]).length+1;
    result.push(['Jungtier '+n,n%2?'w':'m',true,false]);
  }
  return result;
}

export function previewAnimals(kind,mode) {
  return previewPopulation(kind,mode).map(([name,sex,young,albino],i)=>({
    id:i+1,name,kind,sex,albino,born:young?0:-7*DAY,genes:{life:50,size:50,charisma:50,fertility:50}
  }));
}

// Compensation retains absolute animal width at every depth and age, regardless of the scene scale.
export const compensatedResidentWidth=(width,ratio)=>width/ratio;
