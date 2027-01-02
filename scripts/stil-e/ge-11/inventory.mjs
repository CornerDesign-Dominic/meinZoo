import {readFileSync,readdirSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
const [folder,target]=process.argv.slice(2)
const lines=['# GE-11 · Symbolbestand','','Die Spalte Messung nennt die CSS-Größe der gerenderten Bildbox bei 390 × 844 Pixeln. Ein Strich bezeichnet Dateien außerhalb der zehn Aufnahmen. Dynamisch zusammengesetzte Namen sind den jeweiligen Ansichten zugeordnet.','','| Datei | Herkunft | Verwendung | Messung |','| --- | --- | --- | --- |']
const usage={
 'adult juvenile senior':'Lebensphase · Tiertafel, Tierdetails und Wiki',
 'albino genes':'Fellfarbe, Gene und Träger · Tiertafel und Lager',
 'pregnant recovering':'Tiertafel und Zuchtstatus',
 'ready':'Zuchtstatus in den Tierdetails',
 'status-en status-lc status-vu status-invasive':'Schutzstatus und Invasivität · Wiki',
 'climate-dry climate-forest climate-savanna':'Klima · Wiki',
 'detail-breeding detail-clock':'Zucht und Restzeiten',
 'detail-death':'Rückkehrbericht',
 'detail-release':'Auswilderung und Automatik',
 'detail-saved':'Speicherhinweis',
 'detail-lock':'Freischaltung und Standausbau',
 'animal-holding animal-market animal-place':'Lager, Markt und Einsetzen',
 'office-animals office-pens office-stands':'Büro · Bestandslisten und Konto',
 'office-finances office-faq office-nursery office-stand-build':'Büro · Finanzen, Hilfe, Aufzucht und Standbau',
 'settings diary forschung':'Büro · Einstellungen, Tagebuch und Genlabor',
 'build-enclosure zoo-layout':'Gehegebau und Zooaufbau',
 'placement-grip':'Reihenfolge der Anlagen',
 'placement-drinks placement-food':'Reserve im Cache, Anordnung nutzt Standbild',
 'placement-merch':'Backlog · kein aktiver Stand',
 'checkbox-off checkbox-on':'Lager und Verzeichnis · CSS-Fallback zu GE-10',
 'automatik info statistik tiere verwaltung':'Gehege und Unterseiten',
 'shop-design':'Kassen- und Standdesign',
 'map-chevron':'Listen und Filter',
 'back office wiki zoo':'Navigation und Übersichten',
 'jump-start shop-area task-book':'Eingang, Karte und Aufgabenbuch',
 'coin token star guests calendar':'Kopfleiste, Preise und Anzeigen',
 'action-button hud-sign-square placement-oak placement-birch portrait-frame':'Flächen und Rahmen der bisherigen Oberfläche',
 'walkway-sign hud-sign':'Ältere Flächen ohne aktive Symbolrolle',
 'male female':'Geschlecht · Porträts, Markt, Gehege und Wiki'
}
const readings=new Map()
for(const file of readdirSync(folder).filter(n=>n.endsWith('.json'))){
  for(const [name,w,h] of JSON.parse(readFileSync(join(folder,file)))){
    const key=name.startsWith('wiki-sex')?(name.endsWith('-m')?'male.svg':'female.svg'):name
    if(!readings.has(key))readings.set(key,new Set())
    readings.get(key).add(w+' × '+h)
  }
}
const files=readdirSync('assets').filter(n=>/^ui-.*\.webp$/.test(n)).concat(['male.svg','female.svg'])
for(const file of files){
  const key=file.replace(/^ui-/,'').split('.')[0]
  const source=['11','09'].find(n=>existsSync('scripts/stil-e/ge-'+n+'/art/'+file))
  const place=Object.entries(usage).find(([keys])=>keys.split(' ').includes(key))
  if(!place)throw Error(file)
  lines.push('| '+file+' | '+(source?'GE-'+source:'Bestand')+' | '+place[1]+' | '+[...(readings.get(file)??['–'])].join(', ')+' |')
}
writeFileSync(target,lines.join('\n')+'\n')
