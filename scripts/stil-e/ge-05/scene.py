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
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/meinzoo-ge05')
out.mkdir(exist_ok=True,parents=True)
draft=root/'species-drafts/beaver'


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
            src="import {previewFrame} from '/scripts/stil-e/ge-04c/motion.js';\n"+src
            assert src.count('animal.walkDistance +=')==2
            src=src.replace('animal.walkDistance +=','animal.travelSeconds=(animal.travelSeconds??0)+seconds; animal.walkDistance +=')
            src=src.replace('animalAnimationFrame(kind, position)','previewFrame(kind, position)')
            # Wet tiles use three columns. A shore crossing can keep the same tile index.
            src=src.replace('if (tile !== last.tile) {',"""const columns=kind==='beaver'&&swimming?3:animalAtlasColumns;
  if (tile!==last.tile || columns!==last.columns) {
    last.columns=columns;""").replace('tile % animalAtlasColumns','tile % columns').replace('tile / animalAtlasColumns','tile / columns')
            assert 'last.columns=columns' in src and src.count('startPlay(animal);')==1
            src=src.replace('startPlay(animal);',"""if(kind==='beaver'){
              animal.pose=1; animal.action='stand';
              animal.waiting=animal.pauseDuration=1.2;
              animal.playDelay=20;
            }else startPlay(animal);""")
            return route.fulfill(content_type='application/javascript',body=
                src+'\n'+(here.parent/'ge-04/scenario.js').read_text())
        if url.path.startswith('/species/beaver/images/'):
            name=Path(url.path).name
            folder='ge-04c' if name.endswith('animation.webp') else 'ge-03'
            path=draft/folder/'images'/name
            if path.exists():
                return route.fulfill(path=path)
            if name.endswith("animation.webp"): return route.abort()
    return serve(route)

def run(browser,count=5,record=False,w=390,h=844,mode="capture"):
    fixture=json.loads(subprocess.check_output(['node',here.parent/'fixture.mjs',str(count)]))
    beavers='--beavers' in sys.argv
    if beavers and count==5: fixture['animals'][3]['albino']=True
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
    hab=page.locator('.pixel-beaver .pixel-habitat')
    hab.wait_for(timeout=5000)
    hab.evaluate("h=>h.closest('.pixel-scroll').scrollLeft+=h.getBoundingClientRect().x+h.offsetWidth/2-innerWidth/2")
    for css in ['ge-02/palette.css','ge-06/landscape.css','ge-09/frame.css','ge-10/controls.css','ge-11/icons.css','ge-04c/compact.css']:
        page.add_style_tag(url=origin+'/scripts/stil-e/'+css)
    page.add_script_tag(path=here.parent/"ge-09/fit.js")
    if mode=='capture': page.clock.run_for(300)
    page.wait_for_function("window.ge04 && document.querySelector('.habitat-background')?.naturalWidth",polling=50,timeout=4000)
    page.evaluate("""async ()=>{
      const sprites=[...document.querySelectorAll('.pixel-beaver .pixel-animal')];
      await document.fonts.ready;
      await Promise.all(sprites.flatMap(el=>[el.dataset.landAtlas,el.dataset.swimAtlas]).map(async src=>{
        const i=new Image();i.src=src;await i.decode();
        if(i.naturalWidth!==(src.includes('swim-animation')?576:768)||i.naturalHeight!==288)throw Error(src);
      }));
      ge04.prepare()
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
    def shot(name):
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
        if w==390 and not record:
            page.screenshot(path=out/(name+'.png'))
    print(w,count,marks,page.evaluate("""()=>[...document.querySelectorAll('.sim-visitor')].map(e=>[e.dataset.look,Math.round(e.getBoundingClientRect().x)]).filter(x=>x[1]>-40&&x[1]<innerWidth)"""),flush=True)
    assert page.locator('.pixel-beaver .pixel-resident').count()==count
    if count==1:
        shot('einzeln')
        page.close()
        return
    assert page.evaluate('''()=>[true,false].every(child=>[...document.querySelectorAll(".sim-visitor")].some(e=>{
      const r=e.getBoundingClientRect();
      return e.dataset.look.startsWith('child')===child && r.right>0 && r.left<innerWidth;
    }))''')
    shot('gruppe')
    if record:
        video=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','20','-i','-',
            '-an','-vcodec','libx264','-threads','3','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',
            str(out/('Biber-Ruhe.mp4' if beavers else 'GE-05-Referenzszene.mp4'))],stdin=subprocess.PIPE)
    elapsed=0
    depths=set()
    def segment(n,end=None):
        nonlocal elapsed
        start=page.evaluate("document.querySelector('.pixel-scroll')?.scrollLeft")
        for i in range(n):
            if end is not None:
                u=(i+1)/n
                scroll(start+(end-start)*u*u*(3-2*u))
            page.clock.run_for(50)
            elapsed+=50
            if beavers and elapsed<=18000:
                data=page.evaluate("""()=>ge04.current().map((a,i)=>{
                  const el=document.querySelectorAll('.pixel-beaver .pixel-resident')[i];
                  const sprite=getComputedStyle(el.querySelector('.pixel-animal'));
                  const d=a.swim?.depth??0;
                  const wet=d>.001, frame=+el.dataset.animalFrame;
                  if(wet!==!!el.dataset.swim||wet!==sprite.backgroundImage.includes('swim-animation')||
                     sprite.backgroundSize!==(wet?'300% 200%':'400% 200%')||
                     +el.style.getPropertyValue('--animal-column')!==frame%(wet?3:4)||
                     +el.style.getPropertyValue('--animal-row')!==Math.floor(frame/(wet?3:4))||
                     a.play||frame>=(wet?6:8))throw Error('Incorrect beaver state');
                  return wet?(d<1.5?1:d<2.5?2:3):0;
                })""")
                depths.update(data)
            if record:
                page.evaluate('t=>cashier.forEach(a=>a.currentTime=t)',elapsed)
                video.stdin.write(page.screenshot(type='jpeg',quality=96))
    if beavers:
        segment(110)
        shot('schwimmen')
        segment(108,middle+52)
        segment(100,middle)
        segment(44)
        assert depths=={0,1,2,3},depths
        shot('ufer')
    else:
        segment(115)
        shot('wasser')
        segment(44,stand)
        segment(48)
        shot('wagen')
        segment(84,0)
        segment(50)
        shot('kasse')
        segment(46,middle)
        segment(44)
    tap('.pixel-beaver .pixel-plaque')
    segment(54)
    shot('detail')
    if beavers:
        if record:
            video.stdin.close()
            assert video.wait()==0
        assert not errors,errors
        print('Depths',sorted(depths))
        page.close()
        return
    tap('[data-pen-section=tiere]')
    segment(34)
    for i in range(24):
        page.evaluate('u=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*u*u*(3-2*u))',(i+1)/24)
        segment(1)
    segment(26)
    shot('tiere')
    assert page.locator('.animal-board-ticket').count()==5
    tap('nav [data-page=zoo]')
    segment(36)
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
        data=page.evaluate((here.parent/'measure.js').read_text().replace('4:10','4:2').replace('20,27','4,7'))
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
