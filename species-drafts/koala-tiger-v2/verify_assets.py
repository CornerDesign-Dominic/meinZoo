"""Read-only validation of packaged graphics. No claim about animation artistry."""
from pathlib import Path
from PIL import Image
import hashlib, json
from itertools import product
root=Path(__file__).parent
manifest={}
def inspect(p,size):
 im=Image.open(p);im.verify();im=Image.open(p)
 assert im.format=='WEBP' and im.mode=='RGBA' and im.size==size,(p,im.mode,im.size)
 a=im.getchannel('A'); lo,hi=a.getextrema(); assert lo==0 and hi>=240,(p,'alpha missing')
 box=a.point(lambda x:255 if x>128 else 0).getbbox(); assert box
 bytes=p.read_bytes()
 manifest[str(p.relative_to(root))]={'size':list(im.size),'alphaBbox':box,'sha256':hashlib.sha256(bytes).hexdigest(),'bytes':len(bytes)}
 return im
for sp in ('koala','tiger'):
 s=root/'species'/sp/'images'
 for sex,age,coat in product(('m','w'),('juvenile','adult','senior'),('','-albino')):
  inspect(s/f'{sex}-{age}{coat}.webp',(192,192))
 inspect(s/'wiki.webp',(192,192))
 inspect(s/'pose-0.webp',(96,72))
 inspect(s/'habitat.webp',(960,640))
 for variant in ('m-adult','w-adult','juvenile'):
  for coat in ('','-albino'):
   inspect(root/'masters'/sp/f'{variant}{coat}.webp',(576,432))
   p=root/'atlases'/sp/f'{variant}{coat}.webp'
   assert p.exists(),p
   im=inspect(p,(384,720))
   prefix='' if variant=='m-adult' else sp+'-w-' if variant=='w-adult' else sp+'-cub-'
   mapped=s/(prefix+('albino-' if coat else '')+'animation.webp')
   inspect(mapped,(384,720))
   assert mapped.read_bytes()==p.read_bytes(),mapped
   for i in range(40):
    x,y=i%4*96,i//4*72
    a=im.crop((x,y,x+96,y+72)).getchannel('A')
    box=a.point(lambda x:255 if x>128 else 0).getbbox()
    assert box and a.getextrema()[0]==0 and a.getextrema()[1]>240,(p,i)
    assert box[0]>=1 and box[1]>=1 and box[2]<=95 and box[3]<=72,(p,i,'cell border')
inspect(root/'aux-assets'/'ui-status-en.webp',(64,64))
out=root/'asset-manifest.json';out.write_text(json.dumps(manifest,indent=2)+'\n')
print(f'{len(manifest)} WebP files verified (RGBA, size, alpha, atlas cells where present), SHA-256 manifest {out}')
