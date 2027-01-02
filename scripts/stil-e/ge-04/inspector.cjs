const fs=require('node:fs');
const {join}=require('node:path');
const src=join(__dirname,'../../../species-drafts/beaver/ge-04/images');
const images=Object.fromEntries(fs.readdirSync(src).filter(f=>f.endsWith('.webp'))
  .map(f=>[f,'data:image/webp;base64,'+fs.readFileSync(join(src,f)).toString('base64')]));
const html=fs.readFileSync(join(__dirname,'inspector.html'),'utf8');
fs.writeFileSync(process.argv[2]||'/tmp/Biber-Bewegungen.html',html.replace('/* ATLAS */{}',JSON.stringify(images)));
