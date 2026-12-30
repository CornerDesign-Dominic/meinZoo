// Automatisch erstellt mit npm run species. Quellen unter species/<id>/.
export const registry = {
  "wombat": {"animal":{"name":"Wombat","enclosureName":"Wombatgehege","latin":"Vombatus ursinus","region":"Südostaustralien und Tasmanien","climate":"forest","area":40,"adultGroup":{"m":[1,1],"w":[1,2]},"price":40,"lifespan":[15,23],"bodyLength":[80,120],"adult":{"w":2,"m":2},"reproduction":{"attempts":1,"base":14,"litter":[1,1],"gestation":7101370,"birthInterval":57600000},"appeal":17,"adultReward":20,"feed":7,"fact":"Wombats graben unterirdische Baue. Die Öffnung ihres Beutels zeigt nach hinten.","food":"Gräser, Kräuter und Seggen"},"plan":{"min":3,"max":5,"area":140,"fence":"mesh","basePrice":6000},"adultReleasePrice":400,"growth":{"means":[92.5,107.5],"sigma":3,"tail":115,"half":0.75},"genetics":{"senior":[15,19],"mortality":20,"fertility":[30,60],"analysis":500}},
  "bear": {"animal":{"name":"Braunbär","enclosureName":"Braunbärengehege","latin":"Ursus arctos","region":"Europa, Asien und Nordamerika","climate":"forest","area":95,"adultGroup":{"m":[1,1],"w":[1,2]},"price":270,"lifespan":[22,32],"bodyLength":[150,280],"adult":{"w":4,"m":5},"reproduction":{"attempts":1,"base":7,"litter":[2,3],"gestation":49709589,"birthInterval":216000000},"appeal":44,"adultReward":80,"feed":22,"fact":"Braunbären finden Futter mit ihrem feinen Geruchssinn. Die Jungen kommen meist in der Winterhöhle zur Welt.","food":"Beeren, Wurzeln, Insekten, Fisch und Fleisch"},"plan":{"min":3,"max":6,"area":320,"fence":"steel","basePrice":25000},"adultReleasePrice":1400,"growth":{"means":[190,240],"sigma":10,"tail":265,"half":2.5},"genetics":{"senior":[20,25],"mortality":26,"fertility":[10,40],"analysis":3000}},
  "ibex": {"animal":{"name":"Alpensteinbock","enclosureName":"Alpensteinbockgehege","latin":"Capra ibex","region":"Alpen, felsige Gebirgslandschaften","climate":"forest","area":40,"adultGroup":{"m":[1,1],"w":[1,2]},"price":24,"lifespan":[15,20],"bodyLength":[75,170],"adult":{"w":2,"m":1.5},"reproduction":{"attempts":1,"base":27,"litter":[1,1],"gestation":40241096,"birthInterval":86400000},"appeal":12,"adultReward":10,"feed":6,"fact":"Alpensteinböcke sind an steile Felswände angepasst.","food":"Gräser, Kräuter und Blätter"},"plan":{"min":3,"max":5,"area":120,"fence":"mesh","basePrice":3500},"adultReleasePrice":200,"growth":{"means":[105,135],"sigma":6,"tail":150,"half":1.5},"genetics":{"senior":[11,14],"mortality":15,"fertility":[30,60],"analysis":250}}
};
export const speciesUpdates = {
  "basis": ["wombat","bear","ibex"]
};

const select=key=>Object.fromEntries(Object.entries(registry).map(([id,data])=>[id,data[key]]));
export const species=select('animal');
export const enclosurePlans=select('plan');
export const adultReleasePrices=select('adultReleasePrice');
export const growth=select('growth');
export const genetics=select('genetics');
