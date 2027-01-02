import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const [folder,target]=process.argv.slice(2)
const scenes={tafel:'Tiertafel',traechtig:'Trächtigkeit',senior:'Senior und Erholung',erholung:'Erholungszeit',bereit:'Zuchtbereit',gehege:'Gehege',buero:'Büro',bauen:'Bauen und Betrieb',markt:'Tiermarkt',artenschutz:'Artenschutz'}
const images=Object.keys(scenes).map(name=>'data:image/png;base64,'+readFileSync(join(folder,name+'.png')).toString('base64'))
writeFileSync(target,`<!doctype html>
<html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>meinZoo · Symbole und Tierstatus</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#422512;background:#f9e7c7;font:15px system-ui}
main{width:min(100%,460px);margin:auto;padding:10px}
nav{display:grid;grid-template-columns:46px 1fr 46px;gap:6px;margin:9px 0}
select,button{background:#fffae9;color:#432715;border:1px solid #995730;border-radius:8px;
font:600 16px system-ui;text-align:center;min-height:44px;min-width:0;cursor:pointer}
button{color:white;background:#465d33;font-size:23px}
header{display:flex;justify-content:space-between}
img{display:block;width:auto;max-width:100%;height:auto;max-height:calc(100dvh - 135px);margin:auto;cursor:zoom-in;
border-radius:8px;box-shadow:0 4px 14px #4b2d182b;image-rendering:pixelated}
img.large{position:fixed;inset:0;max-height:100dvh;background:#201c16;box-shadow:0 0 0 150vmax #201c16;cursor:zoom-out;border-radius:0}
p{text-align:center;font-size:13px;margin:8px 0}
@media(max-height:500px){img{max-height:none}}
</style>
<main><header><b>meinZoo · Handyansichten</b><output></output></header>
<nav><button aria-label="Zurück">‹</button><select aria-label="Ansicht">${Object.values(scenes).map(s=>'<option>'+s+'</option>').join('')}</select><button aria-label="Weiter">›</button></nav>
<img tabindex="0" role="button" aria-label="Vollbild umschalten">
<p>Zum Vergrößern antippen · 390 × 844 Pixel</p></main>
<script>
const frames=${JSON.stringify(images)}
const [prev,next]=document.querySelectorAll('button'),picker=document.querySelector('select'),img=document.querySelector('img')
function change(n){
  picker.selectedIndex=(picker.selectedIndex+n+frames.length)%frames.length
  img.src=frames[picker.selectedIndex]
  img.alt=picker.value
  document.querySelector('output').textContent=(picker.selectedIndex+1)+' / '+frames.length
}
prev.onclick=()=>change(-1)
next.onclick=()=>change(1)
picker.onchange=()=>change(0)
img.onclick=()=>img.classList.toggle('large')
document.onkeydown=e=>{
  if(e.key==='Escape')img.classList.remove('large')
  if(e.target===img && ['Enter',' '].includes(e.key)){e.preventDefault();img.click()}
  if(e.target!==picker && ['ArrowLeft','ArrowRight'].includes(e.key))change(e.key==='ArrowRight'?1:-1)
}
change(0)
</script></html>`)
