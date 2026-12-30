"""Verify matching normalized size, foot anchors and nonidentical walk steps."""
from pathlib import Path
from PIL import Image,ImageChops
import json
root=Path(__file__).parent
report={}
for sp in ('koala','tiger'):
 data={}
 for variant in ('m-adult','w-adult','juvenile'):
  normal=root/'atlases'/sp/f'{variant}.webp'
  alb=root/'atlases'/sp/f'{variant}-albino.webp'
  a=json.loads(normal.with_suffix('.json').read_text())['cells'];b=json.loads(alb.with_suffix('.json').read_text())['cells']
  delta=[]
  for i in range(40):
   bx=a[str(i)]['bbox'];by=b[str(i)]['bbox']
   assert bx[3]>=69 and by[3]>=69,(sp,variant,'bottom anchor',i)
   delta.append([abs((bx[2]-bx[0])-(by[2]-by[0])), abs((bx[3]-bx[1])-(by[3]-by[1]))])
  # Independent variants are paired at a common size, allowing small drawing variations.
  bbox20=[a['20']['bbox'],b['20']['bbox']]
  widths=[v[2]-v[0] for v in bbox20]
  assert all(abs(w-(49 if sp=='koala' else 69))<=1 for w in widths),(sp,variant,widths)
  assert max(d[0] for d in delta)<=9 and max(d[1] for d in delta)<=9,(sp,variant,'paired pose disagreement',delta)
  motion={}
  for p in (normal,alb):
   im=Image.open(p)
   for row in range(5):
    tiles=[im.crop((col*96,row*72,(col+1)*96,(row+1)*72)) for col in range(4)]
    raw=[t.tobytes() for t in tiles]
    assert len(set(raw))==4,(p,row,'duplicate frame')
   motion[p.name]='20 distinct walk frames, 5 rows'
  data[variant]={'neutralStandBbox':bbox20,'maxPairWidthDelta':max(d[0] for d in delta),'maxPairHeightDelta':max(d[1] for d in delta),'motion':motion}
 report[sp]=data
(root/'atlas-pair-test.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report))
