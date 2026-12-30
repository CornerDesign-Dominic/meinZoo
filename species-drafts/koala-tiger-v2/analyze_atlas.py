from pathlib import Path
from PIL import Image
import subprocess,re,json
root=Path(__file__).parent
records={}
for p in sorted((root/'source').glob('*atlas-*.png')):
 im=Image.open(p);w,h=im.size
 q=subprocess.check_output(['magick',str(p),'-alpha','extract','-threshold','50%','-define','connected-components:verbose=true','-connected-components','8','null:'],text=True)
 obj=[tuple(int(m[i]) for i in [1,2,3,4,5,6]) for line in q.splitlines() if (m:=re.search(r'^\s*(\d+): (\d+)x(\d+)\+(\d+)\+(\d+) [\d.,-]+ (\d+) srgb\(255,255,255\)',line))]
 large=[it for it in obj if it[-1]>w*h/1000]
 cells={}
 issues=[]
 for idx,ww,hh,x,y,size in large:
  c=int((x+ww/2)/w*4);r=int((y+hh/2)/h*10);index=r*4+c
  if index in cells: issues.append('duplicate '+str(index))
  cells[index]=[idx,ww,hh,x,y,size]
 if len(cells)!=40: issues.append('missing '+str(sorted(set(range(40))-set(cells))))
 if len(large)!=40:issues.append('components '+str(len(large)))
 for i,(_,ww,hh,x,y,sz) in cells.items():
  if x==0 or x+ww>=w or y==0 or y+hh>=h:issues.append('canvas border '+str(i))
 maxScale=min(92/max(ww+6 for idx,ww,hh,x,y,size in cells.values()),68/max(hh+6 for idx,ww,hh,x,y,size in cells.values()))
 neutralWidth=cells.get(20,[0,0])[1]
 limit=neutralWidth*maxScale
 records[p.name]={'cells':len(cells),'maxScale':maxScale,'neutralWidth':neutralWidth,'limit':limit,'issues':issues}
 print(f'{p.name}: cells={len(cells)} limit={limit:.1f}, issues={issues}')
(root/'atlas-source-assessment.json').write_text(json.dumps(records,indent=2))
