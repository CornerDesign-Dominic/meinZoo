// Raster sprite atlases, aligned to the original 56 x 80 visitor frames.
const sources = {
  up: './assets/pixel-visitor-up.webp',
  down: './assets/pixel-visitor-down.webp',
  back: './assets/pixel-visitor-back.webp'
};
const frames = {up:[], down:[]};
function unpack(direction,source) {
  const img = new Image();
  img.onload = () => {
    if(img.naturalWidth!==224 || img.naturalHeight!==80) return;
    for(let i=0;i<4;i++){
      const canvas=document.createElement('canvas');
      canvas.width=56; canvas.height=80;
      const ctx=canvas.getContext('2d');
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(img,i*56,0,56,80,0,0,56,80);
      frames[direction][i]=canvas.toDataURL('image/png');
    }
  };
  img.src=source;
}
if(typeof Image!=='undefined'){
  unpack('up',sources.up);
  unpack('down',sources.down);
  const back=new Image(); back.src=sources.back;
}
export function visitorFrame(direction,index,standing){
  if(standing)return sources.back;
  return frames[direction]?.[index]||'./assets/pixel-visitor-'+index+'.webp';
}
