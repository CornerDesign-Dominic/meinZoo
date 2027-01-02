"""Local GE-01 captures. No server, network, persistent profile or real accounts."""
import json
import os
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
out = Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/meinzoo-ge01').resolve()
origin = 'http://zoo.test'
auth = """export function getFirebaseAccount(){throw Error("Offline")};
export async function startAccount(){
 const initialSave=window.fixture;
 initialSave.updated=Date.now();
 let saved=structuredClone(initialSave);
 return {initialSave, session:{current:()=>true,uid:'local'},
 store:{save:z=>saved=structuredClone(z),read:()=>structuredClone(saved)}};
}"""

def serve(route):
    url = urlsplit(route.request.url)
    path = (root / url.path.lstrip('/')).resolve()
    if url.netloc != 'zoo.test' or root not in path.parents or not path.is_file():
        return route.abort()
    if path == root/'firebase-auth.js':
        return route.fulfill(content_type='application/javascript',body=auth)
    route.fulfill(path=path)

def capture(browser, count):
    fixture = subprocess.check_output(['node',here/'fixture.mjs',str(count)],text=True)
    page = browser.new_page(viewport=dict(width=390,height=844),is_mobile=True,
                            has_touch=True,device_scale_factor=1,service_workers='block')
    errors=[]
    page.on('console',lambda msg: print(msg.text[:240]) if msg.type=='error' else None)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.route('**/*',serve)
    page.add_init_script('window.fixture='+fixture+""";
      let seed=216;
      Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
      const frame=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>frame(t=>{if(!window.freeze)fn(t)});
    """)
    page.goto(origin+'/index.html')
    habitat=page.locator('.pixel-beaver .pixel-habitat')
    try:
        habitat.wait_for(timeout=5000)
        habitat.evaluate("h=>h.closest('.pixel-scroll').scrollLeft+=h.getBoundingClientRect().x+h.offsetWidth/2-195")
        page.wait_for_function("document.querySelector('.habitat-background')?.naturalWidth && document.querySelector('.sim-visitor')",timeout=5000)
    except Exception:
        print(errors,page.locator('body').inner_text()[:250])
        raise
    assert habitat.locator('.pixel-resident').count()==count
    assert habitat.locator('[data-juvenile]').count()==max(0,count-2)
    result=page.evaluate("""async ()=>{
      const frame=()=>new Promise(requestAnimationFrame);
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('.pixel-beaver img')].map(i=>i.decode()));
      const start=await frame();
      for(let i=0;i<120;i++)await frame();
      const elapsed=performance.now()-start;
      return {readyMs:Math.round(start),fps:+(120000/elapsed).toFixed(1)};
    }""")
    print(count,result,errors)
    if count==1:
        page.wait_for_function("""()=>{
          const b=document.querySelector('.pixel-resident').getBoundingClientRect();
          return b.left>5 && b.right<385;
        }""",timeout=20000)
    result.update(page.evaluate((here/'measure.js').read_text()))
    assert page.locator('.sim-visitor[data-look^=child]').count()
    assert page.locator('.sim-visitor:not([data-look^=child])').count()
    page.evaluate("window.freeze=true")
    page.screenshot(path=out/f'{count}.png')
    scroll=page.locator('.pixel-scroll')
    box=habitat.bounding_box()
    print(count,box,errors)
    left=round(scroll.evaluate('s=>s.scrollLeft')+box['x'])
    width=round(box['width'])
    assert abs(box['x']+width/2-195)<2
    scroll.evaluate('(s,x)=>s.scrollLeft=x',left+width-165)
    stand=page.locator('[data-visitor-type="stand"]').first
    assert 0<stand.bounding_box()['x']<390
    stand.locator("img").first.evaluate("img=>img.decode()")
    page.screenshot(path=out/f'{count}-stand.png')
    # Only the habitat and the path, without stationary navigation.
    page.add_style_tag(content='.pixel-zoo > button {visibility:hidden}')
    parts=[]
    for offset in (0,width-390):
        scroll.evaluate('(s,x)=>s.scrollLeft=x',left+offset)
        assert abs(habitat.bounding_box()['x']+offset)<1
        part=out/f'{count}-{offset}.png'
        top=round(box['y'])
        page.screenshot(path=part,clip=dict(x=0,y=top,width=390,height=round(scroll.bounding_box()['height']+scroll.bounding_box()['y'])-top))
        parts.append(part)
    subprocess.run(['convert',parts[0],'(',parts[1],'-gravity','East','-crop',f'{width-390}x+0+0','+repage',')','+append',out/f'{count}-wide.png'],check=True)
    for part in parts:
        part.unlink()
    assert not errors,errors
    page.close()
    return result

if __name__ == "__main__":
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:

        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        report={'chromium':browser.version}
        for count in (1,5):
            report[str(count)]=capture(browser,count)
        browser.close()
        (out/'measurements.json').write_text(json.dumps(report,indent=2)+'\n')
        for path in out.glob('[15]*.png'):
            if path.stem in ('1','5','1-wide','5-wide','1-stand','5-stand'):
                subprocess.run(['convert',path,'-define','webp:lossless=true',path.with_suffix('.webp')],check=True)
        reference=(root/'docs/stil-e/Biber-Stil-E.png').as_uri()
        (out/'index.html').write_text(f"""<!doctype html><html lang="de"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>GE-01 · Bibervergleich</title>
        <style>body{{margin:0 auto;width:fit-content;background:#fff9e9;color:#3e2818;font:16px system-ui}}
        section{{display:flex;gap:12px}}img{{display:block}}h2{{font-size:18px}}</style>
        <h1>GE-01 · Biber</h1>
        <section><div><h2>Aktueller Zweig · fünf Biber</h2><img src="5.webp" width="390"></div>
        <div><h2>Stil E · statische Vorlage</h2><img src="{reference}" width="390"></div></section>
        <section><div><h2>Einzeltier</h2><img src="1.webp"></div>
        <div><h2>Übergang zum Stand</h2><img src="5-stand.webp"></div></section>
        <h2>Gesamte Breite</h2><img src="1-wide.webp"><br><img src="5-wide.webp"></html>""")
        print(out/'index.html')
