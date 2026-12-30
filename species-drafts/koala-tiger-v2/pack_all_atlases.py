from pathlib import Path
import json,subprocess,concurrent.futures,sys
root=Path(__file__).parent
records=json.loads((root/'atlas-source-assessment.json').read_text())
jobs=[]
for sp in ('koala','tiger'):
 targetWidth=49 if sp=='koala' else 69
 for variant in ('m-adult','w-adult','juvenile','m-adult-albino','w-adult-albino','juvenile-albino'):
  f=f'{sp}-atlas-'+('prototype' if variant=='m-adult' else variant)+'.png'
  d=records[f];assert not d['issues']
  scale=targetWidth/d['neutralWidth']
  out=root/'atlases'/sp/f'{variant}.webp'
  jobs.append((root/'source'/f,out,scale))
def job(row):
 source,out,scale=row
 r=subprocess.run([sys.executable,str(root/'pack_atlas.py'),str(source),str(out),str(scale)],text=True,capture_output=True)
 out.with_suffix('.log').write_text(r.stdout+r.stderr)
 if r.returncode!=0:print(f'ERROR: {out}: {r.stderr}',flush=True);return False
 print(r.stdout.strip(),flush=True);return True
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
 results=list(pool.map(job,jobs))
assert all(results)
