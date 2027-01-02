"""Browser-only GE-11 preview. Use the same zoo, routes and scale as GE-04."""
import json,copy
import os
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
from preview import serve,origin,root
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/symbols')
out.mkdir(exist_ok=True,parents=True)
movie='--movie' in sys.argv
fixture=json.loads(subprocess.check_output(['node',here.parent/'fixture.mjs','5']))
# Local examples for simultaneous status comparisons. Never write a real save.
animals=fixture['animals']
now=fixture['time']
fixture['pens'][0]['breedingPaused']=False
for i,a in enumerate(animals):
    a['name']=['Bruno','Mira','Fips','Lotte','Nala'][i]
    a['nextAttempt']=now+86400000
    if i==2: a["born"]=0
animals[2]['albino']=True

def intercept(route):
    url=urlsplit(route.request.url)
    art=here/"art"/Path(url.path).name
    if not art.is_file(): art=here.parent/"ge-09/art"/art.name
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

def preview(browser,w,h,mode):
    zoo=copy.deepcopy(fixture)
    male,mother=zoo["animals"][:2]
    if mode=="traechtig": mother["pregnancy"]=dict(due=now+7350000,father=male.copy())
    if mode=="erholung":
        mother["recoveryUntil"]=now+4130000
        male["born"]=now-int((male["seniorAge"]+.1)*86400000)
    page=browser.new_page(viewport=dict(width=w,height=h),is_mobile=w<1000,
                          has_touch=True,device_scale_factor=1,service_workers='block')
    page.set_default_timeout(4000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',intercept)
    page.clock.install(time=1700000000)
    page.clock.pause_at(1700000001)
    page.add_init_script('window.fixture='+json.dumps(zoo)+""";
      let seed=216;Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
    """)
    page.goto(origin+'/index.html')
    page.locator('.pixel-beaver .pixel-habitat').wait_for(timeout=5000)
    for css in ['ge-02/palette.css','ge-06/landscape.css','ge-09/frame.css','ge-10/controls.css','ge-11/icons.css']:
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
        sizes=page.evaluate("""async()=>{
          await document.fonts.ready;
          const icons=[...document.querySelectorAll('img.chrome-icon[src],.wiki-sex')];
          await Promise.all(icons.filter(i=>i.tagName==='IMG').map(i=>i.decode()));
          return icons.filter(i=>i.offsetWidth).map(i=>[i.src?.split('/').pop()||i.className,i.offsetWidth,i.offsetHeight]);
        }""")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(name,w)
        if movie:
            record(46)
            if name in ['tafel','senior','buero']:
                record(21,300)
        if w==390 and not movie:
            page.screenshot(path=out/(name+'.png'))
            (out/(name+'.json')).write_text(json.dumps(sizes))
        print(w,name,flush=True)
    scroll(middle)
    page.clock.run_for(160)
    tap('.pixel-beaver .pixel-plaque')
    if mode=='traechtig': shot('gehege')
    tap('[data-pen-section=tiere]')
    if mode!='bereit': shot('tafel' if mode=='traechtig' else 'senior')
    assert page.locator('.animal-badge-ready').count()==0
    assert page.locator('.animal-badge-juvenile').count()
    assert page.locator('.animal-badge-albino').count()
    assert page.locator('.animal-badge-senior').count()==int(mode=='erholung')
    assert page.locator('.detail-portrait[aria-label*=Weiblich]').count()
    assert page.evaluate("""()=>[...document.querySelectorAll('.animal-board-values,.animal-badge')].every(e=>e.scrollWidth<=e.clientWidth+1)""")
    tap('.animal-board-ticket[data-id="'+str(mother['id'])+'"]')
    status={'traechtig':'pregnant','erholung':'recovering','bereit':'ready'}[mode]
    assert page.locator('.animal-badge-'+status).count(),(mode,page.locator('main').inner_text()[:250])
    shot(mode)
    if mode=='bereit':
        tap('nav [data-page=office]')
        page.evaluate("document.querySelector('.office-overview').scrollIntoView()")
        page.evaluate('window.scrollBy(0,-75)')
        shot('buero')
        page.evaluate('window.scrollTo(0,document.body.scrollHeight)')
        shot('bauen')
        if not movie:
            tap('[data-open=market]')
            assert page.locator('[data-action=buy][aria-label*=Weibchen]').count()
            assert page.locator('[data-action=buy][aria-label*=Männchen]').count()
            shot('markt')
        tap('nav [data-page=wiki]')
        page.locator('#wiki-search').fill('Biber')
        tap('[data-wiki-kind=beaver]')
        tap('[data-wiki-tab=origin]')
        page.evaluate('window.scrollTo(0,document.body.scrollHeight)')
        shot('artenschutz')
    assert not errors,errors
    page.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    if movie:
        video=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','20','-i','-',
            '-an','-vcodec','libx264','-threads','2','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',
            str(out/'Zoo-Symbole.mp4')],stdin=subprocess.PIPE)
    for w,h in [(390,844),(320,640),(360,800),(430,932),(844,390),(1280,800)]:
        for mode in ['traechtig','erholung','bereit']:
            preview(browser,w,h,mode)
        if movie or '--quick' in sys.argv: break
    if movie:
        video.stdin.close()
        assert video.wait()==0
    browser.close()
