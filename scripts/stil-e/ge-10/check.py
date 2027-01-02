"""Browser-only GE-10 preview. Use the same zoo, routes and scale as GE-04."""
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
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/controls')
out.mkdir(exist_ok=True,parents=True)
movie='--movie' in sys.argv
fixture=json.loads(subprocess.check_output(['node',here.parent/'fixture.mjs','5']))
fixture['animals'][3]['albino']=True

def intercept(route):
    url=urlsplit(route.request.url)
    art=here.parent/"ge-09"/'art'/Path(url.path).name
    if not art.is_file(): art=here.parent/"ge-08/art"/art.name
    if not art.is_file() and art.name.startswith(("pixel-cashier","pixel-visitor")): art=here.parent/"ge-07/art"/art.name
    if url.netloc=='zoo.test' and url.path.startswith('/assets/') and art.is_file():
        return route.fulfill(path=art)
    if url.netloc=='zoo.test' and url.path.startswith('/species/beaver/images/'):
        name=Path(url.path).name
        folder='ge-04' if name.endswith('animation.webp') else 'ge-03'
        path=root/'species-drafts/beaver'/folder/'images'/name
        if path.exists():
            return route.fulfill(path=path)
    return serve(route)

def preview(browser,w,h):
    page=browser.new_page(viewport=dict(width=w,height=h),is_mobile=w<1000,
                          has_touch=True,device_scale_factor=1,service_workers='block')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',intercept)
    page.clock.install(time=1700000000)
    page.clock.pause_at(1700000001)
    page.add_init_script('window.fixture='+json.dumps(fixture)+""";
      let seed=216;Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
    """)
    page.goto(origin+'/index.html')
    page.locator('.pixel-beaver .pixel-habitat').wait_for(timeout=5000)
    for css in ['ge-02/palette.css','ge-06/landscape.css','ge-09/frame.css','ge-10/controls.css']:
        page.add_style_tag(url=origin+'/scripts/stil-e/'+css)
    page.add_script_tag(path=here.parent/"ge-09/fit.js")
    marks=page.evaluate("""async()=>{
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('header img,nav img,.pixel-zoo .chrome-icon,.pixel-painting:not([data-src])')].filter(i=>i.src).map(i=>i.decode()));
      const s=document.querySelector('.pixel-scroll');
      function center(q){
        const b=document.querySelector(q).getBoundingClientRect();
        return b.x+s.scrollLeft+b.width/2-innerWidth/2
      }
      window.cashier=document.getAnimations().filter(a=>a.effect.target.closest('.pixel-cashier'));
      cashier.forEach(a=>a.pause());
      return [center('.pixel-beaver'),center('.pixel-stand')]
    }""")
    def scroll(x):
        page.evaluate("x=>document.querySelector('.pixel-scroll').scrollLeft=x",x)
    page.clock.run_for(200)
    middle,stand=marks
    def tap(selector):
        page.locator(selector).first.evaluate("e=>{const b=e.getBoundingClientRect();if(b.top<75||b.bottom>innerHeight-62)e.scrollIntoView({block:'center',behavior:'instant'})}")
        box=page.locator(selector).first.bounding_box()
        assert box,selector
        page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
        page.clock.run_for(150)
    def record(frames,dy=0):
        start=page.evaluate("window.scrollY")
        for i in range(frames):
            if dy:
                u=(i+1)/frames
                page.evaluate("y=>window.scrollTo(0,y)",start+dy*u*u*(3-2*u))
            page.clock.run_for(50)
            video.stdin.write(page.screenshot())
    def shot(name):
        page.clock.run_for(250)
        page.evaluate("document.fonts.ready")
        if movie:
            record(32 if name not in ('info','auswahl','preise') else 44)
            if name=='auswahl':
                record(18,300)
                record(25)
        elif w==390: page.screenshot(path=out/(name+'.png'))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(name,w)
        print(w,name,flush=True)
    tap('nav [data-page=wiki]')
    shot('liste')
    page.locator('#wiki-search').fill('Biber')
    tap('[data-wiki-kind=beaver]')
    shot('wiki')
    tap('[data-wiki-tab=origin]')
    assert page.locator('[aria-selected=true][data-wiki-tab=origin]').count()
    shot('wildnis')
    tap('nav [data-page=zoo]')
    scroll(middle)
    page.clock.run_for(120)
    tap('.pixel-beaver .pixel-plaque')
    tap('[data-pen-section=automatik]')
    shot('automatik')
    tap('.automation-info')
    shot('info')
    tap('dialog [data-close]')
    toggle=page.locator('.enclosure-automation-toggle').first
    previous=toggle.get_attribute('aria-pressed')
    tap('.enclosure-automation-toggle')
    shot('schalter')
    assert toggle.get_attribute('aria-pressed')!=previous
    tap('.release-settings input[name=newborn]')
    if not movie: page.clock.run_for(3700)
    shot('auswahl')
    assert page.locator('input[name=newborn]').is_checked()
    tap('nav [data-page=zoo]')
    scroll(stand)
    page.clock.run_for(120)
    tap('.pixel-stand')
    shot('preise')
    price=page.locator('.shop-price').first
    old=price.inner_text()
    tap('.shop-price button[data-value]:last-child')
    assert price.inner_text()!=old
    shot('preis-neu')
    assert not errors,errors
    page.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    if movie:
        video=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','20','-i','-',
            '-an','-vcodec','libx264','-threads','2','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',
            str(out/'Zoo-Bedienelemente.mp4')],stdin=subprocess.PIPE)
    try:
        for w,h in [(390,844),(320,640),(360,800),(430,932),(844,390),(1280,800)]:
            preview(browser,w,h)
            if movie or '--quick' in sys.argv: break
    finally:
        if movie:
            video.stdin.close()
            assert video.wait()==0
        browser.close()
