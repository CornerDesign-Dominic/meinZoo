// Pixel sprite variants of the original visitor: auburn ponytail, ochre shirt,
// blue denim shorts, brown backpack and hiking shoes. Same 56 x 80 canvas.
const P = (fill, points) => '<polygon fill="'+fill+'" points="'+points+'"/>';
const R = (fill,x,y,w,h) => '<rect fill="'+fill+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>';
const palette = {
  outline:'#4b3023', hair:'#9e4c28', hairLight:'#ce8043', hairDark:'#683820',
  skin:'#d59861', skinLight:'#f1ba7c', skinDark:'#a56340', shirt:'#d49b3b',
  shirtLight:'#efbd54', shirtDark:'#a56c28', blue:'#486a80', blueLight:'#7594a2',
  blueDark:'#304859', bag:'#765036', bagLight:'#ab7849', shoe:'#655345', sole:'#b2a08a'
};
const c=palette;
function limb(hip,knee,foot,far=false) {
  const [hx,hy]=hip,[kx,ky]=knee,[fx,fy]=foot;
  const skin=far?c.skinDark:c.skin, light=far?c.skin:c.skinLight;
  const line=(a,b,color,width)=>'<path d="M'+a.join(' ')+' L'+b.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="square" stroke-linejoin="miter"/>';
  return line(hip,knee,c.outline,9)+line(hip,knee,skin,6)+line(knee,foot,c.outline,8)+line(knee,foot,skin,5)+line([kx-1,ky],[fx-1,fy-2],light,2)+P(c.outline,(fx-5)+','+(fy-2)+' '+(fx+4)+','+(fy-2)+' '+(fx+7)+','+(fy+3)+' '+(fx+7)+','+(fy+5)+' '+(fx-6)+','+(fy+5))+R(c.shoe,fx-4,fy-1,10,4)+R(c.sole,fx-5,fy+3,11,2);
}
function make(direction,frame,standing=false){
  const back=direction==='back'||direction==='up';
  const diagonal=direction!=='back';
  const step=standing?0:[-8,0,8,0][frame];
  const bob=standing?0:[0,-1,0,-1][frame];
  const shift=diagonal?3:0;
  let s='<g transform="translate('+shift+' '+bob+')">';
  const legA=back?[22,55]:[23,55],legB=[32,55];
  const liftA=standing?0:frame===1?5:0,liftB=standing?0:frame===3?5:0;
  s+=limb(legB,[32-step*.28,63-liftB],[32-step*.66,73-liftB],true);
  s+=limb(legA,[22+step*.28,63-liftA],[22+step*.66,73-liftA]);
  s+=P(c.outline,'17,43 35,43 38,50 36,58 29,59 27,53 25,59 17,58 15,51');
  s+=P(c.blue,'18,45 34,45 36,51 34,56 30,56 27,50 24,56 18,56 17,51');
  s+=R(c.blueLight,19,46,15,2)+R(c.blueDark,27,51,2,5);
  // Arms and shirt.
  const swing=standing?0:Math.round(step*.35);
  s+=P(c.outline,'17,24 12,27 10,35 '+(11-swing)+',44 '+(16-swing)+',45 19,33 21,27');
  s+=P(c.skin,'13,29 12,35 '+(13-swing)+',43 '+(16-swing)+',43 17,33 19,28');
  s+=P(c.outline,'18,22 23,20 32,20 38,24 41,32 36,35 35,44 17,45 16,34 12,31 14,25');
  s+=P(c.shirt,'19,24 24,22 31,22 37,25 39,31 35,33 33,43 19,43 18,32 14,30 16,26');
  s+=R(c.shirtLight,20,24,11,2)+P(c.shirtDark,'32,25 36,27 35,34 33,42 29,43 30,34');
  s+=P(c.outline,'36,29 41,32 41,37 '+(36+swing)+',46 '+(31+swing)+',44 35,36 34,32');
  s+=P(c.skin,'37,33 39,34 39,37 '+(35+swing)+',44 '+(33+swing)+',43 36,37');
  // Neck and face/hair silhouette.
  s+=R(c.outline,23,17,10,8)+R(c.skin,25,18,6,6);
  if(back){
    s+=P(c.outline,'19,5 23,2 32,2 37,6 39,12 36,19 31,22 23,21 18,16 17,10');
    s+=P(c.hair,'21,5 24,3 31,4 35,7 37,12 34,18 30,20 23,19 19,15 19,10');
    s+=P(c.hairLight,'22,5 26,4 31,5 34,8 30,7 25,8 21,12 20,10');
    s+=P(c.hairDark,'34,10 36,14 32,19 27,20 25,17 30,16');
    if(diagonal)s+=P(c.skinLight,'36,10 39,12 40,15 36,16 35,19 32,19 34,15');
    s+=P(c.outline,'23,11 19,13 17,19 17,26 20,30 25,28 26,23 24,19 26,15');
    s+=P(c.hair,'22,13 20,16 19,24 21,28 24,26 24,22 22,19 24,15');
    s+=R(c.hairLight,20,18,2,6);
    // Backpack visible from behind, with straps and flap.
    s+=P(c.outline,'20,25 33,25 36,29 36,40 33,44 20,44 17,40 17,30');
    s+=P(c.bag,'21,27 32,27 34,30 34,40 31,42 21,42 19,39 19,30');
    s+=R(c.bagLight,21,28,10,3)+R(c.bagLight,21,34,11,2)+R(c.outline,25,34,3,4)+R('#c9a46c',26,35,1,2);
  }else{
    s+=P(c.outline,'19,6 24,2 32,3 37,7 38,11 41,14 38,17 35,21 26,22 20,17 17,12');
    s+=P(c.skin,'24,7 33,6 36,9 36,13 39,14 36,16 34,19 28,20 23,16');
    s+=P(c.skinLight,'29,8 34,9 35,12 34,15 30,17 27,14');
    s+=R(c.outline,33,12,2,2)+R(c.skinDark,33,17,3,1);
    s+=P(c.hair,'19,7 24,3 32,4 36,7 33,9 28,8 25,12 23,17 20,16 18,12');
    s+=P(c.hairLight,'21,7 25,5 31,5 32,7 26,7 23,11 20,12');
    s+=P(c.outline,'20,12 16,13 13,18 12,24 16,29 21,26 21,21 19,18 23,15');
    s+=P(c.hair,'19,14 16,16 14,23 16,27 19,25 19,21 17,18 21,15');
    s+=R(c.hairLight,15,19,2,5);
    s+=P(c.outline,'17,26 12,27 11,34 12,41 17,44 20,40 19,30');
    s+=P(c.bag,'15,28 13,30 13,39 17,42 18,39 17,30');
    s+=R(c.bagLight,14,30,3,6)+P(c.bag,'22,23 24,23 28,35 26,36');
    s+=R(c.shirtLight,25,28,6,2);
  }
  s+='</g>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="56" height="80" viewBox="0 0 56 80" shape-rendering="crispEdges">'+s+'</svg>');
}
const frames={up:Array.from({length:4},(_,i)=>make('up',i)),down:Array.from({length:4},(_,i)=>make('down',i)),back:make('back',0,true)};
export function visitorFrame(direction,index,standing){
  if(standing)return frames.back;
  return frames[direction]?.[index]||'./assets/pixel-visitor-'+index+'.webp';
}
