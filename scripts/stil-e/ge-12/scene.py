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
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/meinzoo-ge12')
out.mkdir(exist_ok=True,parents=True)
draft=root/'species-drafts/ibex'


def intercept(route):
    url=urlsplit(route.request.url)
    art=here.parent/"ge-11"/"art"/Path(url.path).name
    if not art.is_file(): art=here.parent/"ge-09/art"/art.name
    if not art.is_file(): art=here.parent/"ge-08/art"/art.name
    if not art.is_file() and art.name.startswith(("pixel-cashier","pixel-visitor")): art=here.parent/"ge-07/art"/art.name
    if url.netloc=='zoo.test' and url.path.startswith('/assets/') and art.is_file():
        return route.fulfill(path=art)
    if url.netloc=='zoo.test':
        if url.path=='/habitat-motion.js':
            src=(root/'habitat-motion.js').read_text()
            src="import {previewFrame} from '/scripts/stil-e/ge-12/motion.js';\n"+src
            assert src.count('animal.walkDistance +=')==2
            src=src.replace('animal.walkDistance +=','animal.travelSeconds=(animal.travelSeconds??0)+seconds; animal.walkDistance +=')
            src=src.replace('animalAnimationFrame(kind, position)','previewFrame(kind, position)')
            assert src.count('startPlay(animal);')==1
            src=src.replace('startPlay(animal);',"""if(kind==='ibex'){
              animal.pose=1; animal.action='stand';
              animal.waiting=animal.pauseDuration=1.2;
              animal.playDelay=20;
            }else startPlay(animal);""")
            return route.fulfill(content_type='application/javascript',body=
                src+'\n'+(here/'scenario.js').read_text())
        if url.path.startswith('/species/ibex/images/'):
            name=Path(url.path).name
            folder='ge-12'
            path=draft/folder/'images'/name
            if path.exists():
                return route.fulfill(path=path)
            if name.endswith('animation.webp'):
                return route.abort()
    return serve(route)

def run(browser,count=5,record=False,w=390,h=844,mode="capture"):
    fixture=json.loads(subprocess.check_output(['node',here/'fixture.mjs',str(count)]))
    if count==5: fixture['animals'][3]['albino']=True
    page=browser.new_page(viewport=dict(width=w,height=h),device_scale_factor=int(os.getenv("DPR","1")),
                          is_mobile=True,has_touch=True,service_workers='block')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(4000)
    page.route('**/*',intercept)
    if mode=='capture':
        page.clock.install(time=1700000000)
        page.clock.pause_at(1700000001)
    page.add_init_script('window.fixture='+json.dumps(fixture)+""";
        let seed=216;
        Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
    """)
    page.goto(origin+'/index.html')
    hab=page.locator('.pixel-ibex .pixel-habitat')
    hab.wait_for(timeout=5000)
    hab.evaluate("h=>h.closest('.pixel-scroll').scrollLeft+=h.getBoundingClientRect().x+h.offsetWidth/2-innerWidth/2")
    for css in ['ge-02/palette.css','ge-06/landscape.css','ge-09/frame.css','ge-10/controls.css','ge-11/icons.css','ge-12/compact.css']:
        page.add_style_tag(url=origin+'/scripts/stil-e/'+css)
    page.add_script_tag(path=here.parent/"ge-09/fit.js")
    if mode=='capture': page.clock.run_for(300)
    page.wait_for_function("window.ge12 && document.querySelector('.habitat-background')?.naturalWidth",polling=50,timeout=4000)
    page.evaluate("""async ()=>{
      const sprites=[...document.querySelectorAll('.pixel-ibex .pixel-animal')];
      await document.fonts.ready;
      await Promise.all(sprites.map(el=>getComputedStyle(el).backgroundImage.split('"')[1]).map(async src=>{
        const i=new Image();i.src=src;await i.decode();
        if(i.naturalWidth!==768||i.naturalHeight!==288)throw Error(src);
      }));
      if(sprites.some(s=>getComputedStyle(s).backgroundSize!=='400% 200%'))throw Error('Incorrect ibex grid');
      ge12.prepare()
    }""")
    if mode=='play':
        page.set_default_timeout(0)
        page.wait_for_event("close",timeout=0)
        return
    if mode=='touch':
        touch_check(page,w,h)
        assert not errors,errors
        page.close()
        return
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
      return [center('.pixel-ibex'),center('.pixel-stand')]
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
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
        name=str(count)+'-'+name
        if w==390 and not record:
            page.screenshot(path=out/(name+'.png'))
    print(w,count,marks,page.evaluate("""()=>[...document.querySelectorAll('.sim-visitor')].map(e=>[e.dataset.look,Math.round(e.getBoundingClientRect().x)]).filter(x=>x[1]>-40&&x[1]<innerWidth)"""),flush=True)
    assert page.locator('.pixel-ibex .pixel-resident').count()==count
    if count==1: shot('einzeln')
    if count==5: assert page.evaluate('''()=>[true,false].every(child=>[...document.querySelectorAll(".sim-visitor")].some(e=>{
      const r=e.getBoundingClientRect();
      return e.dataset.look.startsWith('child')===child && r.right>0 && r.left<innerWidth;
    }))''')
    if count==5: shot('gruppe')
    if record:
        video=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','20','-i','-',
            '-an','-vcodec','libx264','-threads','3','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',
            str(out/'GE-12-Steinbock-Ruhe.mp4')],stdin=subprocess.PIPE)
    elapsed=0
    jumps=set()
    def segment(n,end=None):
        nonlocal elapsed
        start=page.evaluate("document.querySelector('.pixel-scroll')?.scrollLeft")
        for i in range(n):
            if end is not None:
                u=(i+1)/n
                scroll(start+(end-start)*u*u*(3-2*u))
            page.clock.run_for(50)
            elapsed+=50
            if elapsed<9000:
                state=page.evaluate("""()=>{
                  const a=ge12.current()[0];
                  return [a.node,a.climb,document.querySelector('.pixel-ibex .pixel-resident').dataset.animalFrame]
                }""")
                if state[1]!=None and state[2]=='7':
                    if state[0]=='toe' and 'toe' not in jumps: shot('sprung')
                    jumps.add(state[0])
            if record:
                page.evaluate('t=>cashier.forEach(a=>a.currentTime=t)',elapsed)
                video.stdin.write(page.screenshot(type='jpeg',quality=96))
    segment(40)
    segment(55,middle-103)
    segment(69)
    assert {'toe','lowerGrass','middleLeftShelf'}<=jumps,jumps
    shot('gipfel')
    segment(82,middle+126)
    segment(33)
    shot('unterstand')
    segment(60,middle)
    segment(25)
    tap('.pixel-ibex .pixel-plaque')
    segment(54)
    shot('detail')
    tap('[data-pen-section=tiere]')
    segment(40)
    shot('tiere')
    if count==5:
        for i in range(24):
            page.evaluate('u=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*u*u*(3-2*u))',(i+1)/24)
            segment(1)
        segment(24)
    assert page.locator('.animal-board-ticket:not(.animal-board-add)').count()==count
    if not record:
        tap('nav [data-page=office]')
        tap('[data-open=market]')
        assert page.locator('[data-action=buy]').count()
        shot('markt')
        tap('nav [data-page=wiki]')
        page.locator('#wiki-search').fill('Alpensteinbock')
        tap('[data-wiki-kind=ibex]')
        shot('wiki')
    tap('nav [data-page=zoo]')
    segment(27)
    shot('zurueck')
    if record:
        video.stdin.close()
        assert video.wait()==0
    assert not errors,errors
    page.close()

def touch_check(page,w,h):
    page.wait_for_timeout(350)
    marks=page.evaluate("""()=>{
      const s=document.querySelector('.pixel-scroll');
      return {end:s.scrollWidth-s.clientWidth,mid:s.scrollLeft}
    }""")
    if w==390:
        data=page.evaluate((here.parent/'measure.js').read_text().replace('pixel-beaver','pixel-ibex').replace('4:10','4:2').replace('20,27','4,6').replace('a.dataset.landAtlas', '''getComputedStyle(a).backgroundImage.split('"')[1]'''))
        (out/'masse.json').write_text(json.dumps(data,indent=2)+'\n')
    if marks['end']>0:
        session=page.context.new_cdp_session(page)
        left=page.locator('.pixel-scroll')
        def drag(a,b):
            for i in range(13):
                session.send('Input.dispatchTouchEvent',dict(type='touchStart' if not i else 'touchMove',
                    touchPoints=[dict(x=round(a+(b-a)*i/12),y=round(h*.46))]))
                page.wait_for_timeout(18)
            session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
            page.wait_for_timeout(400)
            return left.evaluate('s=>s.scrollLeft')
        start=drag(w*.24,w*.76)
        assert start<marks['mid']-30
        assert drag(w*.76,w*.24)>start+30
        page.wait_for_function("""()=>{
          const s=document.querySelector('.pixel-scroll'),style=s.parentNode.style;
          return Math.abs(parseFloat(style.getPropertyValue('--backdrop-shift'))+.28*s.scrollLeft)<1 &&
                 Math.abs(parseFloat(style.getPropertyValue('--midground-shift'))+.58*s.scrollLeft)<1;
        }""",timeout=3000)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print(w,h,marks,flush=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),headless='--play' not in sys.argv)
        if '--play' in sys.argv:
            run(browser,mode='play')
        elif '--touch' in sys.argv:
            for w,h in [(390,844),(320,640),(360,800),(430,932),(844,390),(1280,800)]:
                run(browser,w=w,h=h,mode='touch')
        elif '--movie' in sys.argv:
            run(browser,record=True)
        else:
            run(browser,1)
            run(browser)
        browser.close()
