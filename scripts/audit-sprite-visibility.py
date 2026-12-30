from PIL import Image
from pathlib import Path
import numpy as np, json, argparse, re
from scipy import ndimage
parser=argparse.ArgumentParser(description='Measure sprite bounds and terrain-edge contrast; analysis only, no graphics are modified.')
parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
parser.add_argument('--output',type=Path,default=Path('/tmp/meinzoo-visibility-audit.json'))
args=parser.parse_args()
ROOT=args.root.resolve()
ref=(390,844)
depth=lambda y: .82+(y-48)*.0045
def panel(w,h,kind):
 if kind=='wombat': return min(.9*w,.54*h,500)
 return (h-121)*.82*(1.3 if kind=='bear' else 1.17)
def mobile(kind,w):
 css=(ROOT/'species'/kind/'style.css').read_text()
 m=re.search(r'--resident-display-scale\s*:\s*([0-9.]+)',css)
 return float(m.group(1)) if m and w<=600 else 1
def frame(a,i):
 r,c=divmod(i,4);return a[r*144:(r+1)*144,c*192:(c+1)*192]
def bbox(img):
 y,x=np.nonzero(img[:,:,3]>=128);return (x.min(),y.min(),x.max()+1,y.max()+1)
def fsize(img):
 x,y,r,b=bbox(img);return r-x,b-y
def width_at(w,h,kind,rw,d,s):
 return panel(w,h,kind)*rw/100*depth(d)*s*mobile(kind,w)
def rgb_to_lab(rgb):
 c=rgb/255
 c=np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92)
 xyz=c@np.array([[.4124564,.2126729,.0193339],[.3575761,.7151522,.1191920],[.1804375,.0721750,.9503041]])
 xyz=xyz/np.array([.95047,1.,1.08883])
 f=np.where(xyz>(6/29)**3,np.cbrt(xyz),xyz/(3*(6/29)**2)+4/29)
 return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],axis=-1)
visitors=[]
for n in ['pixel-visitor-atlas','pixel-visitor-man-green','pixel-visitor-woman-red']:
 a=np.array(Image.open(ROOT/'assets'/f'{n}.webp').convert('RGBA'));h,w,_=a.shape
 for i in range(16):
  r,c=divmod(i,4); tile=a[r*h//4:(r+1)*h//4,c*w//4:(c+1)*w//4]
  if np.any(tile[:,:,3]>=128):visitors.append(fsize(tile)[1]/(h/4))
print('VISITOR alpha height ratio min median max',min(visitors),np.median(visitors),max(visitors))
H=ref[1]*.11*np.median(visitors)
print('reference vis height',H)
report={}
for p in sorted((ROOT/'species').iterdir()):
 k=p.name;data=json.loads((p/'data.json').read_text());h=json.loads((p/'habitat.json').read_text());an=json.loads((p/'animation.json').read_text());rw=h['residentWidth']
 bg=np.array(Image.open(p/'images/habitat.webp').convert('RGBA'))
 variants=[]
 for sex,pref,scale in [('m','',1),('w',an.get('female',''),an.get('femaleScale',1)),('cub',an.get('juvenile',''),an.get('juvenileScale',.64))]:
  for alb in [False,True]:
   name=(pref+'-' if pref else '')+('albino-' if alb else '')+'animation.webp'
   arr=np.array(Image.open(p/'images'/name).convert('RGBA'))
   d=75;W=width_at(*ref,k,rw,d,scale);stand=frame(arr,20)
   wh=np.array(fsize(stand))*W/192
   walk=np.array([fsize(frame(arr,i)) for i in range(4)])*W/192
   test_frames=[0,1,2,3,4,8,12,16,20,23,25,27]
   nodes=dict(h['nodes'])
   # Water nodes use the actual swim atlas and climbing nodes use actual climbing frames where applicable.
   if k=='beaver':
    swimname=(pref+'-' if pref else '')+('albino-' if alb else '')+'swim-animation.webp'
    swim=np.array(Image.open(p/'images'/swimname).convert('RGBA'))
   else:swim=None
   records=[]
   for node,(x,y) in nodes.items():
    water=node in h.get('waterNodes',[])
    tree=node in h.get('climbNodes',[])
    depthY=h.get('surfaceDepth',{}).get(node,y)
    arr2=swim if water and swim is not None else arr
    inds=([0,1,2,3,4,8,12,16]+(list(range(20,40)) if 'Gate' in node else []) if water else ([20,21,22,23,24,25,26,27] if tree else test_frames))
    if tree and an.get('continuousClimb'):inds=sorted(set(an['continuousClimb']['frames']+[an['continuousClimb']['hold'],an['continuousClimb']['rest']]))
    w=width_at(*ref,k,rw,depthY,scale);wpx=int(round(w));hpx=int(round(w*.75))
    # Compare visible inner edge of sprite with the actual terrain directly beneath it.
    X=(x/100)*bg.shape[1];Y=(y/100)*bg.shape[0]
    sx=bg.shape[1]/panel(*ref,k);sy=bg.shape[0]/(panel(*ref,k)/1.5)
    xx=X+(np.arange(wpx)+.5-wpx/2)*sx
    yy=Y+(np.arange(hpx)+.5-hpx)*sy
    Xs,Ys=np.meshgrid(xx,yy);coords=np.stack([Ys,Xs])
    bg_rgb=np.stack([ndimage.map_coordinates(bg[:,:,c].astype(float),coords,order=1,mode='nearest') for c in range(3)],axis=-1)
    bg_lab=rgb_to_lab(bg_rgb)
    for i in inds:
     tile=np.array(Image.fromarray(frame(arr2,i)).resize((wpx,hpx),Image.Resampling.BILINEAR))
     rgb=tile[:,:,:3].astype(float)
     alpha=tile[:,:,3].astype(float)/255
     mask=alpha>=.7
     edge=mask&(~ndimage.binary_erosion(mask))
     if edge.sum()<5:continue
     comp=rgb*alpha[:,:,None]+bg_rgb*(1-alpha[:,:,None]);lab=rgb_to_lab(comp)
     de=np.linalg.norm(lab-bg_lab,axis=-1);dl=np.abs(lab[:,:,0]-bg_lab[:,:,0])
     v=de[edge];l=dl[edge]
     # Flag edges that are weak in both lightness and overall color, not a WCAG rule.
     weak=((v<20)&(l<12)).mean()
     records.append((float(weak),float(np.median(v)),node,i))
   vals=np.array([r[0] for r in records]);medde=np.median([r[1] for r in records]);worst=sorted(records,reverse=True)[:3]
   variants.append({'sex':sex,'alb':alb,'stand':np.round(wh,1).tolist(),'walk':np.round(np.mean(walk,axis=0),1).tolist(),'walk_width_range':np.round([min(walk[:,0]),max(walk[:,0])],1).tolist(),'weak_mean':round(float(vals.mean()),2),'weak_p90':round(float(np.quantile(vals,.9)),2),'median_de':round(float(medde),1),'worst':worst,'samples':len(vals),'size_ratios':{f'{w}x{ht}':round(fsize(stand)[0]*width_at(w,ht,k,rw,d,scale)/192/(min(120,max(48,ht*.11))*np.median(visitors)),2) for w,ht in [(360,800),(390,844),(430,932),(1360,922)]}})
 report[k]={'name':data['animal']['name'],'width':rw,'panel':round(panel(*ref,k),1),'bodyLength':data['animal']['bodyLength'],'variants':variants}
 print(k,'panel',round(panel(*ref,k)), 'rw',rw,'body',data['animal']['bodyLength'])
 for v in variants:print(v['sex'],v['alb'],'stand',v['stand'],'walk',v['walk'],'weak',v['weak_mean'],v['weak_p90'],'medDe',v['median_de'],'worst',v['worst'][0],'size ratio',v['size_ratios'])
args.output.write_text(json.dumps(report,indent=2))
