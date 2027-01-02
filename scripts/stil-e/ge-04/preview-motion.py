"""Isolated browser capture with production routing, clock, CSS and animation functions."""
import json
import os
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
from preview import serve,origin,root
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/meinzoo-ge04')
out.mkdir(exist_ok=True,parents=True)
draft=root/'species-drafts/beaver'

def intercept(route):
    url=urlsplit(route.request.url)
    if url.netloc=='zoo.test':
        if url.path=='/habitat-motion.js':
            return route.fulfill(content_type='application/javascript',body=
                (root/'habitat-motion.js').read_text()+'\n'+(here/'scenario.js').read_text())
        if url.path.startswith('/species/beaver/images/'):
            name=Path(url.path).name
            folder='ge-04' if name.endswith('animation.webp') else 'ge-03'
            path=draft/folder/'images'/name
            if path.exists():
                return route.fulfill(path=path)
    return serve(route)

def run(browser,coat,count=5,record=False):
    fixture=json.loads(subprocess.check_output(['node',here.parent/'fixture.mjs',str(count)]))
    for i,animal in enumerate(fixture['animals']):
        animal['albino']=coat=='albino' or (coat=='mixed' and i in (0,3))
    page=browser.new_page(viewport=dict(width=390,height=844),device_scale_factor=1,
                          is_mobile=True,has_touch=True,service_workers='block')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',intercept)
    page.clock.install(time=1700000000)
    page.clock.pause_at(1700000001)
    page.add_init_script('window.fixture='+json.dumps(fixture)+""";
        let seed=216;
        Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
    """)
    page.goto(origin+'/index.html')
    hab=page.locator('.pixel-beaver .pixel-habitat')
    hab.wait_for(timeout=5000)
    hab.evaluate("h=>h.closest('.pixel-scroll').scrollLeft+=h.getBoundingClientRect().x+h.offsetWidth/2-innerWidth/2")
    for style in ['palette.css','parts.css']:
        page.add_style_tag(path=here.parent/'ge-02'/style)
    page.add_script_tag(path=here.parent/'ge-02/parts.js')
    page.evaluate('applyScene()')
    page.clock.run_for(300)
    page.wait_for_function("window.ge04 && document.querySelector('.habitat-background')?.naturalWidth",polling=50,timeout=4000)
    page.evaluate("""async ()=>{
      const sprites=[...document.querySelectorAll('.pixel-beaver .pixel-animal')];
      await document.fonts.ready;
      await Promise.all(sprites.flatMap(el=>[el.dataset.landAtlas,el.dataset.swimAtlas]).map(async src=>{
        const i=new Image();i.src=src;await i.decode();
        if(i.naturalWidth!==768||i.naturalHeight!==1440)throw Error(src);
      }));
      ge04.prepare()
    }""")
    if record:
        video=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','25','-i','-',
            '-an','-vcodec','libx264','-threads','2','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',
            str(out/'Biber-Stil-E.mp4')],stdin=subprocess.PIPE)
    visited=set()
    actions=set()
    depths=set()
    try:
        for i in range(450 if record else 225):
            page.clock.run_for(40 if record else 80)
            states=page.evaluate('ge04.snapshot()')
            assert len(states)==count
            for node,depth,action,frame,wet,image in states:
                visited.add(node)
                actions.add(action)
                depths.add(0 if depth<=.001 else 1 if depth<1.5 else 2 if depth<2.5 else 3)
                assert wet==(depth>.001)==('swim-animation' in image),states
                assert frame in range(40)
            if record:
                png=page.screenshot()
                video.stdin.write(png)
                if i in (4,95,170,325):
                    (out/f'frame-{i}.png').write_bytes(png)
    finally:
        if record:
            video.stdin.close()
            assert video.wait()==0
    print(coat,count,sorted(visited),actions,depths,errors)
    assert depths=={0,1,2,3} and {'waterWestLip','waterEastLip','rightWaterAccess'}<=visited
    if count==5:
        assert 'circle' in actions and 'sleep' in actions
    page.emulate_media(reduced_motion='reduce')
    page.clock.run_for(300)
    def pose():
        return page.locator('.pixel-resident').evaluate_all("els=>els.map(e=>[e.style.cssText,e.dataset.animalFrame,e.dataset.swim])")
    stopped=pose()
    page.clock.run_for(1800)
    assert stopped==pose() and all(not row[-1] for row in stopped)
    assert not errors,errors
    page.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    if '--movie' in sys.argv:
        run(browser,'mixed',record=True)
    else:
        run(browser,'normal',1)
        for coat in ['normal','albino','mixed']:
            run(browser,coat)
    browser.close()
