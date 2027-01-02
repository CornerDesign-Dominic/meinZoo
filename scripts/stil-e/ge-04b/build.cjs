// Rebuild the preview from GE-04. Keep the 192 x 144 cell and ground anchor.
const sharp = require('sharp'), fs = require('node:fs'), path = require('node:path');
const base = path.resolve(__dirname,'../../../species-drafts/beaver');
const source = path.join(base,'ge-04/images'), dest = path.join(base,'ge-04b/images');
fs.mkdirSync(dest,{recursive:true});
(async()=>{
  for(const name of fs.readdirSync(source).filter(n=>n.endsWith('animation.webp'))){
    const block=3;
    const w=192/block,h=144/block;
    const cells=[];
    for(let i=0;i<40;i++){
      const left=i%4*192,top=Math.floor(i/4)*144;
      const data=await sharp(path.join(source,name)).extract({left,top,width:192,height:144})
        .resize(w,h).sharpen({sigma:.65}).ensureAlpha().raw().toBuffer();
      for(let j=0;j<data.length;j+=4){
        // Retain the crown at middle water depth for the pale female.
        const crown=name==="beaver-w-albino-swim-animation.webp" && i===22 && Math.floor(j/(4*w))===32;
        data[j+3]=data[j+3]>=(crown?90:120)?255:0;
        for(let k=j;k<j+3;k++) data[k]=data[j+3]?Math.min(255,Math.round(data[k]/8)*8):0;
      }
      if(!data.some((v,j)=>j%4===3&&v))throw Error(name+' '+i);
      cells.push({left,top,input:await sharp(data,{raw:{width:w,height:h,channels:4}})
        .resize(192,144,{kernel:'nearest'}).png().toBuffer()});
    }
    await sharp({create:{width:768,height:1440,channels:4,background:'#0000'}})
      .composite(cells).webp({lossless:true}).toFile(path.join(dest,name));
  }
})();
