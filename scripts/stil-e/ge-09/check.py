"""Browser-only GE-09 preview. Use the same zoo, routes and scale as GE-04."""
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
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/frame')
out.mkdir(exist_ok=True,parents=True)
movie='--movie' in sys.argv
fixture=json.loads(subprocess.check_output(['node',here.parent/'fixture.mjs','5']))
fixture['animals'][3]['albino']=True

def intercept(route):
    url=urlsplit(route.request.url)
    art=here/'art'/Path(url.path).name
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
    for css in ['ge-02/palette.css','ge-06/landscape.css','ge-09/frame.css']:
        page.add_style_tag(url=origin+'/scripts/stil-e/'+css)
    page.add_script_tag(path=here/'fit.js')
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
        box=page.locator(selector).first.bounding_box()
        assert box,selector
        page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
        page.clock.run_for(150)
    if movie:
        fps=25
        anchors=[(0,0),(3,0),(6,middle),(10,middle),(13,stand),(16,stand)]
        video=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate',str(fps),'-i','-',
            '-an','-vcodec','libx264','-threads','2','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',
            str(out/'Zoo-Spielrahmen.mp4')],stdin=subprocess.PIPE)
        try:
            for (t1,x1),(t2,x2) in zip(anchors,anchors[1:]):
                size=(t2-t1)*fps
                for i in range(size):
                    u=i/size
                    scroll(x1+(x2-x1)*u*u*(3-2*u))
                    page.clock.run_for(40)
                    page.evaluate('t=>cashier.forEach(a=>a.currentTime=t)',t1*1000+i*40+4000)
                    video.stdin.write(page.screenshot())
                print(t2,flush=True)
            # Select the enclosure through the real zoo directory.
            tap('.pixel-map-button')
            target = '[data-zoo-jump="' + str(fixture['pens'][0]['id']) + '"]'
            assert page.locator(target).count()
            page.evaluate("Promise.all([...document.querySelectorAll('nav img,main img')].map(i=>i.decode()))")
            for _ in range(2*fps):
                page.clock.run_for(40)
                video.stdin.write(page.screenshot())
            tap(target)
            assert page.locator('.pixel-beaver').count()
            page.clock.run_for(150)
            for _ in range(4*fps):
                page.clock.run_for(40)
                video.stdin.write(page.screenshot())
        finally:
            video.stdin.close()
            assert video.wait()==0
        assert not errors,errors
        page.close()
        return
    scroll(middle)
    page.clock.run_for(100)
    page.screenshot(path=out/f'zoo-{w}.png')
    page.evaluate("""()=>{
      document.querySelectorAll('.hud-row .currency').forEach((el,i)=>
        [...el.childNodes].find(n=>n.nodeType===3).textContent=['9.876.543','1.234.567','1.234.567,8','7.654.321'][i]);
      document.querySelector('.pixel-beaver .pixel-plaque').textContent='Europäischer Biber am alten Mühlenbach';
    }""")
    page.screenshot(path=out/f'long-{w}.png')
    print(w,h,page.evaluate("""()=>[...document.querySelectorAll('.hud-row,.hud-date,.pixel-beaver .pixel-plaque')].map(e=>[e.clientWidth,e.scrollWidth,getComputedStyle(e).fontSize])"""),flush=True)
    assert page.evaluate("""()=>[...document.querySelectorAll('.hud-row,.hud-date,.pixel-plaque,#navigation button')].every(e=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+(e.matches(".guest-count")?13:1))""")
    assert page.evaluate("""()=>['.pixel-map-button','.pixel-task-button','.pixel-entrance-button'].every(q=>{
        const el=document.querySelector(q),b=el.getBoundingClientRect(),icon=el.querySelector('img').getBoundingClientRect();
        return icon.left>=b.left && icon.top>=b.top && icon.right<=b.right && icon.bottom<=b.bottom &&
          b.bottom<=document.querySelector('nav').getBoundingClientRect().top && b.width>=44 && b.height>=44
    })""")
    page.evaluate("document.querySelector('.pixel-beaver .pixel-plaque').textContent='Biber'")
    for q in ['.guest-count','.pixel-task-button']:
        tap(q)
        assert page.locator('dialog[open]').count(),q
        page.keyboard.press('Escape')
        page.clock.run_for(100)
        assert not page.locator('dialog[open]').count()
    tap('.pixel-map-button')
    assert page.locator('.nav-inner.has-back').count()
    if w in [390,320]: page.screenshot(path=out/f'map-{w}.png')
    assert page.evaluate("""()=>[...document.querySelectorAll('#navigation button')].every(e=>e.scrollWidth<=e.clientWidth+1)""")
    tap('.nav-inner button:first-child')
    assert page.locator('.pixel-zoo').count()
    for dest in ['wiki','office','zoo']:
        tap(f'nav [data-page="{dest}"]')
        assert page.locator(f'nav [data-page="{dest}"][aria-current="page"]').count()
        assert page.locator('nav [aria-current]').count()==1
    scroll(stand)
    tap('.pixel-entrance-button')
    assert page.locator('.pixel-scroll').evaluate('s=>s.scrollLeft')==0
    scroll(middle)
    page.clock.run_for(100)
    tap('.pixel-beaver .pixel-plaque')
    assert page.locator('.nav-inner.has-back').count()
    tap('.nav-inner button:first-child')
    assert page.locator('.pixel-zoo').count()
    assert not errors,errors
    page.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for w,h in [(390,844),(320,640),(360,800),(430,932),(844,390),(1280,800)]:
        preview(browser,w,h)
        if movie:break
    browser.close()
