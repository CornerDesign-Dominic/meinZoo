"""Browser-only GE-07 preview. Use the same zoo, routes and scale as GE-04."""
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
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/visitors')
out.mkdir(exist_ok=True,parents=True)
movie='--movie' in sys.argv
fixture=json.loads(subprocess.check_output(['node',here.parent/'fixture.mjs','5']))
fixture['animals'][3]['albino']=True

def intercept(route):
    url=urlsplit(route.request.url)
    art=here/'art'/Path(url.path).name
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
    if movie:
        page.clock.install(time=1700000000)
        page.clock.pause_at(1700000001)
    page.add_init_script('window.fixture='+json.dumps(fixture)+""";
      let seed=216;Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
    """)
    page.goto(origin+'/index.html')
    hab=page.locator('.pixel-beaver .pixel-habitat')
    hab.wait_for(timeout=5000)
    for css in ['palette.css','parts.css']:
        page.add_style_tag(path=here.parent/'ge-02'/css)
    page.add_script_tag(path=here.parent/'ge-02/parts.js')
    page.evaluate('applyScene()')
    geometry="""()=>[...document.querySelectorAll('.pixel-panel,.pixel-path,.visitor-layer,.pixel-habitat')]
        .map(n=>[n.offsetWidth,n.offsetHeight,n.offsetLeft,n.offsetTop])"""
    before=page.evaluate(geometry)
    page.add_style_tag(url=origin+'/scripts/stil-e/ge-06/landscape.css')
    page.evaluate("""async()=>{
      await document.fonts.ready;
      await Promise.all(['sky','trees','trail','flowers'].map(async name=>{
        const i=new Image();i.src='/scripts/stil-e/ge-06/art/'+name+'.webp';await i.decode()
      }));
    }""")
    assert before==page.evaluate(geometry)
    marks=page.evaluate("""async()=>{
      const {laneY}=await import('/visitor-motion.js');
      const box=q=>document.querySelector(q).getBoundingClientRect();
      const p=box('.pixel-path'),v=box('.pixel-verge'),layer=box('.visitor-layer');
      if(Math.abs(p.top-layer.top)>1 || Math.abs(p.height-layer.height)>1)throw Error('lane layer');
      for(let i=0;i<5;i++){
        const y=p.top+p.height*laneY(i);
        if(y<p.top || y>=v.top)throw Error('lane '+i);
      }
      const s=document.querySelector('.pixel-scroll'),a=box('.pixel-beaver');
      const stand=box('[data-visitor-type="stand"]');
      const start=a.left+s.scrollLeft;
      return {entry:0,gate:start-innerWidth/2,beaver:start+a.width/2-innerWidth/2,
          edge:start+a.width-innerWidth*.42,stand:stand.left+s.scrollLeft+stand.width/2-innerWidth/2,
          end:s.scrollWidth-s.clientWidth};
    }""")
    if movie:
        fps=25
        anchors=[(0,0),(7,0),(10,marks['beaver']),(13,marks['beaver']),
                 (16,marks['stand']),(20,marks['stand'])]
        page.evaluate('''()=>{window.cashier=document.getAnimations().filter(a=>
          a.effect.target.closest('.pixel-cashier'));cashier.forEach(a=>a.pause())}''')
        states=set()
        video=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate',str(fps),'-i','-',
            '-an','-vcodec','libx264','-threads','2','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',
            str(out/'Zoo-Besucher.mp4')],stdin=subprocess.PIPE)
        try:
            for (t1,x1),(t2,x2) in zip(anchors,anchors[1:]):
                size=(t2-t1)*fps
                for i in range(size):
                    u=i/size
                    x=x1+(x2-x1)*u*u*(3-2*u)
                    page.evaluate("x=>document.querySelector('.pixel-scroll').scrollLeft=x",x)
                    page.clock.run_for(40)
                    states.update(page.evaluate('''ms=>{
                      cashier.forEach(a=>a.currentTime=ms);
                      return [...document.querySelectorAll('.sim-visitor-group')].map(n=>n.dataset.visitorState)
                    }''',t1*1000+i*40))
                    video.stdin.write(page.screenshot())
        finally:
            video.stdin.close()
            assert video.wait()==0
        print(sorted(states))
        assert not errors,errors
        page.close()
        return
    for name,x in marks.items():
        page.evaluate("x=>document.querySelector('.pixel-scroll').scrollLeft=x",x)
        page.wait_for_timeout(140)
        if w==390:
            page.screenshot(path=out/(name+'.png'))
    assert before==page.evaluate(geometry)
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
        assert drag(w*.24,w*.76)<marks['end']-30
        assert drag(w*.76,w*.24)>30
        page.wait_for_function("""()=>{
          const s=document.querySelector('.pixel-scroll'),style=s.parentNode.style;
          return Math.abs(parseFloat(style.getPropertyValue('--backdrop-shift'))+.28*s.scrollLeft)<1 &&
                 Math.abs(parseFloat(style.getPropertyValue('--midground-shift'))+.58*s.scrollLeft)<1;
        }""",timeout=3000)
    assert not errors,errors
    print(w,h,marks)
    page.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for w,h in [(390,844),(320,640),(360,800),(430,932),(844,390),(1280,800)]:
        preview(browser,w,h)
        if movie:break
    browser.close()
