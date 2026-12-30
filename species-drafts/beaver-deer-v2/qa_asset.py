"""QA for the decoded, isolated runtime art. Python Pillow + NumPy + SciPy."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
import json, hashlib, sys
P=Path(__file__).parent
rows={}
def check(ok,desc):
    if not ok: raise AssertionError(desc)

for kind in ['beaver','deer']:
    body=P/'species-drafts'/kind/'body-sprites'
    dest=P/'species'/kind/'images'
    names=['m-adult','w-adult','juvenile','m-adult-albino','w-adult-albino','juvenile-albino']
    for path in [*(dest.glob('m-*.webp')),*dest.glob('w-*.webp'),dest/'wiki.webp']:
        im=Image.open(path);check(im.size==(192,192),str(path)+' portrait size')
        check(im.mode=='RGBA',str(path)+' RGBA')
        a=np.array(im.getchannel('A'));check(np.any(a==0),str(path)+' no transparency')
        check(np.count_nonzero(a>=128)>=4000,str(path)+' missing silhouette')
        check(not np.any(a[0]) and not np.any(a[-1]) and not np.any(a[:,0]) and not np.any(a[:,-1]),str(path)+' touches canvas edge')
    check(len(list(dest.glob('m-*.webp')))==6 and len(list(dest.glob('w-*.webp')))==6,'twelve portraits')
    im=Image.open(dest/'habitat.webp');check(im.size==(960,640) and im.mode=='RGBA',kind+' habitat')
    check(np.count_nonzero(np.array(im.getchannel('A'))==0)>20000,kind+' habitat lacks genuine background transparency')
    kindRows={}
    for n in names:
        for folder,dim in [('stand',(96,72)),('master',(576,432))]:
            im=Image.open(body/folder/(n+'.webp'))
            check(im.size==dim and im.mode=='RGBA',str(n)+' '+folder)
        prefix='' if n.startswith('m-') else kind+'-w-' if n.startswith('w-') else kind+'-cub-'
        path=dest/(prefix+('albino-' if n.endswith('-albino') else '')+'animation.webp')
        im=Image.open(path);check(im.size==(384,720) and im.mode=='RGBA',str(path))
        bounds=[]; areas=[]; lumas=[];unique=set()
        for i in range(40):
            r,c=divmod(i,4);tile=im.crop((c*96,r*72,c*96+96,r*72+72))
            arr=np.array(tile);a=arr[:,:,3];opa=a>=128
            yy,xx=np.where(opa)
            check(len(xx)>=150 if kind=='deer' else len(xx)>=400,f'{kind} {n} frame {i} missing silhouette')
            check(66<=int(yy.max())<=70 and 1<=int(xx.min())<=int(xx.max())<=94 and int(yy.min())>=2,f'{kind} {n} frame {i} baseline or clipped')
            keep=ndimage.binary_dilation(opa,iterations=2)
            check(np.count_nonzero((a>0)&(~keep))<=8,f'{kind} {n} frame {i} alpha haze')
            unique.add(hashlib.sha256(tile.tobytes()).hexdigest())
            bounds.append([int(xx.max()-xx.min()+1),int(yy.max()-yy.min()+1)])
            areas.append(int(len(xx)))
            l=arr[:,:,:3][opa]@np.array([.2126,.7152,.0722]);lumas.append(float(l.mean()))
        check(len(unique)==40,f'{kind} {n} repeated frames')
        w,h=np.mean(bounds[:4],axis=0)
        kindRows[n]={'lateralWidthPx':round(w,2),'lateralHeightPx':round(h,2),'minBodyPx':min(areas),'uniqueFrames':len(unique),'lateralLuma':round(np.mean(lumas[:4]),1),'bytes':path.stat().st_size}
    for st in ['m-adult','w-adult','juvenile']:
        normal,albino=kindRows[st],kindRows[st+'-albino']
        for k in ['lateralWidthPx','lateralHeightPx']:
            check(abs(normal[k]-albino[k])<=3,kind+' '+st+' unequal normal/albino sizing: '+k)
        check(normal['lateralLuma']+20<albino['lateralLuma']<225,kind+' '+st+' albino brightness')
    check(kindRows['juvenile']['lateralWidthPx']<.75*kindRows['m-adult']['lateralWidthPx'],kind+' juvenile width')
    check(kindRows['juvenile']['lateralHeightPx']<.75*kindRows['m-adult']['lateralHeightPx'],kind+' juvenile height')
    # Pixel model approximates actual viewport css; no mobile-only scale.
    layout=json.loads((P/'species'/kind/'habitat.json').read_text())
    scale=[]
    for vh in [667,844,932]:
        panelWidth=(vh-121)*.82*1.17
        visitorHeight=min(120,max(48,.11*vh))*.99
        depth=.82+(72-48)*.0045
        row=kindRows['m-adult']
        aw=panelWidth*layout['residentWidth']/100*depth*row['lateralWidthPx']/96
        ah=panelWidth*layout['residentWidth']/100*depth*row['lateralHeightPx']/96
        scale.append({'viewportHeight':vh,'visitorVisiblePixelHeight':round(visitorHeight,1),'animalVisibleWidth':round(aw,1),'animalVisibleHeight':round(ah,1),'widthToVisitor':round(aw/visitorHeight,3),'heightToVisitor':round(ah/visitorHeight,3)})
        if kind=='beaver': check(.58<aw/visitorHeight<.75,kind+' total length relative to visitor')
        else: check(.8<ah/visitorHeight<1.04,kind+' antler silhouette relative to visitor')
    rows[kind]={'frames':kindRows,'renderScaleModel':scale}
print(json.dumps(rows,indent=2))
