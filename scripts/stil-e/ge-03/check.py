"""Render static GE-03 artwork in GE-01's isolated game. No changes to the PWA."""
import base64
from pathlib import Path
import json
import os
import subprocess
import sys
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
from preview import serve,origin
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/meinzoo-ge03')
out.mkdir(exist_ok=True,parents=True)

def capture(browser,width,height,count,coat):
    fixture=json.loads(subprocess.check_output(['node',here.parent/'fixture.mjs',str(count)]))
    for i,animal in enumerate(fixture['animals']):
        animal['albino']=coat=='albino' or (coat=='mixed' and i in (1,3))
    page=browser.new_page(viewport=dict(width=width,height=height),device_scale_factor=1,
                          is_mobile=True,has_touch=True,service_workers='block')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',serve)
    page.add_init_script('window.fixture='+json.dumps(fixture)+""";
        let seed=216;
        Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
        const frame=requestAnimationFrame.bind(window);
        window.requestAnimationFrame=fn=>frame(t=>{if(!window.freeze)fn(t)});
    """)
    page.goto(origin+'/index.html')
    hab=page.locator('.pixel-beaver .pixel-habitat')
    hab.wait_for(timeout=5000)
    hab.evaluate("h=>h.closest('.pixel-scroll').scrollLeft+=h.getBoundingClientRect().x+h.offsetWidth/2-innerWidth/2")
    page.wait_for_function("document.querySelector('.habitat-background')?.naturalWidth && document.querySelector('.sim-visitor')")
    for style in ['palette.css','parts.css']:
        page.add_style_tag(path=here.parent/'ge-02'/style)
    page.add_script_tag(path=here.parent/'ge-02/parts.js')
    page.evaluate('applyScene()')
    page.wait_for_timeout(480)
    page.wait_for_function("!document.querySelector('.visitor-gift')",timeout=6000)
    before=hab.bounding_box()
    sizes=page.evaluate((here/'static.js').read_text())
    assert len(sizes)==count
    assert hab.bounding_box()==before
    assert not errors,errors
    print(width,count,coat,sizes)
    if width==390:
        name='single' if count==1 else coat
        page.screenshot(path=out/(name+'.png'))
        if count==5 and coat=='normal':
            # Capture full width by revealing overflow without changing the mobile viewport.
            hab.evaluate("""h=>{
              const s=h.closest('.pixel-scroll');
              s.scrollLeft+=h.getBoundingClientRect().x;
              document.querySelectorAll('.pixel-zoo > button').forEach(el=>el.hidden=true);
              for(const el of [s,s.parentElement,document.querySelector('main'),document.body,document.documentElement]){
                el.style.overflow='visible';
              }
              s.querySelector('.pixel-track').style.transform='translateX('+(-h.getBoundingClientRect().x)+'px)';
              for(const el of document.querySelectorAll('.pixel-backdrop,.pixel-midground'))el.style.width='720px';
            }""")
            assert abs(hab.bounding_box()['width']-before['width'])<1
            top=round(before['y'])
            raw=page.context.new_cdp_session(page).send('Page.captureScreenshot',dict(
                captureBeyondViewport=True,clip=dict(x=0,y=top,width=round(before['width']),
                height=round(before['height']),scale=1)))
            (out/'wide.png').write_bytes(base64.b64decode(raw['data']))
    page.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for count,coat in [(5,'normal'),(1,'normal'),(5,'mixed'),(5,'albino')]:
        capture(browser,390,844,count,coat)
    for w,h in [(320,640),(360,800),(430,932),(844,390)]:
        capture(browser,w,h,5,'mixed')
    page=browser.new_page(viewport=dict(width=390,height=500),device_scale_factor=2)
    page.route('**/*',serve)
    page.goto(origin+'/scripts/stil-e/ge-03/variants.html')
    assert page.evaluate('document.images.length===18 && [...document.images].every(i=>i.naturalWidth===192)')
    page.screenshot(path=out/'variants.png',full_page=True)
    browser.close()
