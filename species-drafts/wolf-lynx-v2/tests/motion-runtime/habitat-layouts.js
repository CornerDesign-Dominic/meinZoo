import fs from 'node:fs';
const get=(kind,name)=>JSON.parse(fs.readFileSync(new URL('../../species/'+kind+'/'+name+'.json',import.meta.url)));
export const habitatLayouts=Object.fromEntries(['wolf','lynx'].map(k=>[k,get(k,'habitat')]));
export const animations=Object.fromEntries(['wolf','lynx'].map(k=>[k,get(k,'animation')]));
