import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

const [input,output]=process.argv.slice(2)
const images={}
for(const key of ['lion','fox','meerkat','drinks-1','drinks-2','drinks-3','food-1','food-2','food-3']){
  for(const name of key.includes('-')?[key,key+'-mirror']:[key]){
    images[name]='data:image/png;base64,'+readFileSync(join(input,name+'.png')).toString('base64')
  }
}
writeFileSync(output,`<!doctype html>
<html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>meinZoo · Kassen und Verkaufsstände</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#3e281b;background:#faf0d7;font:15px system-ui}
main{width:min(100%,440px);margin:auto;padding:10px;display:grid;gap:8px}
nav{display:flex;gap:5px}button{background:#fffaec;color:inherit;border:1px solid #c9ab7f;
border-radius:11px;font:inherit;font-weight:650;font-size:clamp(12px,3.8vw,15px);padding:0 3px;flex:1;min-height:42px;cursor:pointer}
button[aria-pressed=true]{color:white;background:#34543e;border-color:#263e2e}
header{display:flex;justify-content:space-between;align-items:center;height:32px}
label{display:flex;align-items:center;gap:4px}input{width:20px;height:20px;accent-color:#34543e}
img{display:block;width:auto;max-width:100%;height:auto;max-height:calc(100dvh - 166px);margin:auto;cursor:zoom-in;
border-radius:10px;box-shadow:0 4px 14px #4b2d182b;image-rendering:pixelated}
img.large{position:fixed;inset:0;max-height:100dvh;background:#201c16;box-shadow:0 0 0 150vmax #201c16;cursor:zoom-out;border-radius:0}
[hidden]{display:none}
@media(max-height:540px){img{max-height:none}}
</style>
<main><header><b>meinZoo · Handyansicht</b><label hidden><input type="checkbox">Gespiegelt</label></header>
<nav aria-label="Motiv"></nav><nav aria-label="Variante"></nav>
<img tabindex="0" role="button" aria-label="Vollbild umschalten" title="Zum Vergrößern antippen"></main>
<script>
const frames=${JSON.stringify(images)}
const [groups,options]=document.querySelectorAll('nav'), img=document.querySelector('img'), check=document.querySelector('input')
let group=0,index=0
function buttons(nav,values,selected,change){
  nav.replaceChildren(...values.map((text,i)=>{
    const b=document.createElement('button')
    b.textContent=text
    b.setAttribute('aria-pressed',i===selected)
    b.onclick=()=>{change(i);show();nav.children[i].focus({preventScroll:true})}
    return b
  }))
}
function show(){
  buttons(groups,['Kassen','Getränke','Essen'],group,i=>group=i)
  buttons(options,group?['Stufe 1','Stufe 2','Stufe 3']:['Löwe','Fuchs','Erdmännchen'],index,i=>index=i)
  check.parentNode.hidden=!group
  const key=group?(group===1?'drinks-':'food-')+(index+1)+(check.checked?'-mirror':''):['lion','fox','meerkat'][index]
  img.src=frames[key]
  img.alt=groups.children[group].textContent+' · '+options.children[index].textContent
}
check.onchange=show
img.onclick=()=>img.classList.toggle('large')
document.onkeydown=e=>{
  if(e.key==='Escape')img.classList.remove('large')
  if(e.target===img && ['Enter',' '].includes(e.key)){e.preventDefault();img.click()}
  if(['ArrowLeft','ArrowRight'].includes(e.key)){index=(index+(e.key==='ArrowRight'?1:2))%3;show()}
}
show()
</script></html>`)
