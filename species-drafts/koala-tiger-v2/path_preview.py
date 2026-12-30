"""Diagnostic overlay for inspecting percent path anchors against the habitat image."""
from pathlib import Path
import json,subprocess
root=Path(__file__).parent
for s in ('koala','tiger'):
 h=json.loads((root/'species'/s/'habitat.json').read_text())
 nodes={name:(x*9.6,y*6.4) for name,(x,y) in h['nodes'].items()}
 commands=[]
 def edge(a,b,color):
  commands.append(f"stroke '{color}' stroke-width 4 fill none line {a[0]},{a[1]} {b[0]},{b[1]}")
 for n,m in h['connections']:
  climb=set([n,m]) in [set(x) for x in h.get('climbEdges',[])]
  edge(nodes[n],nodes[m],'#008fe2' if climb else '#fff868')
 for name,p in h['places'].items():
  point=(p['point'][0]*9.6,p['point'][1]*6.4)
  edge(point,nodes[p['access']],'#f25fff')
  commands.append(f"stroke '#19031c' stroke-width 1 fill '#fa4bfa' circle {point[0]},{point[1]} {point[0]+5},{point[1]}")
 for name,pt in nodes.items():
  commands.append(f"stroke '#111927' stroke-width 1 fill white circle {pt[0]},{pt[1]} {pt[0]+4},{pt[1]}")
 args=['magick',str(root/'species'/s/'images'/'habitat.webp'),'-background','#93bfaf','-alpha','remove','-draw',' '.join(commands),str(root/'source'/f'{s}-path-diagnostic.png')]
 subprocess.run(args,check=True)
