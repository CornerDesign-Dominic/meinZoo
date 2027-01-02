"""Browser-only GE-08 preview. Use the same zoo, routes and scale as GE-04."""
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
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/stands')
out.mkdir(exist_ok=True,parents=True)
movie='--movie' in sys.argv
fixture=json.loads(subprocess.check_output(['node',here.parent/'fixture.mjs','5']))
fixture['animals'][3]['albino']=True

def intercept(route):
    url=urlsplit(route.request.url)
    art=here/'art'/Path(url.path).name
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

def preview(browser,w,h,kind,level,gate):
    fixture["entranceDesign"]=gate
    fixture["stands"][0].update(kind=kind,level=level,places=level)
    page=browser.new_page(viewport=dict(width=w,height=h),is_mobile=w<1000,
                          has_touch=True,device_scale_factor=1,service_workers='block')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',intercept)
    if w==390:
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
    scene=page.locator('[data-visitor-type="stand"]')
    gate_image=page.locator('.pixel-entrance .pixel-painting')
    assert gate in gate_image.get_attribute('src')
    assert scene.get_attribute('data-stand-level')==str(level)
    key=f'{kind}-{level}'
    assert key in scene.locator('img').get_attribute('src')
    page.evaluate("""async()=>{
      await Promise.all([...document.querySelectorAll('.pixel-entrance img,.stand-art img')].map(img=>img.decode()));
      window.framesAtGate=document.getAnimations().filter(a=>a.effect.target.closest('.pixel-cashier'));
      framesAtGate.forEach(a=>a.pause())
    }""")
    def capture(name,at_gate=False):
        page.evaluate("""gate=>{
          const s=document.querySelector('.pixel-scroll'),b=document.querySelector('[data-visitor-type="stand"]').getBoundingClientRect();
          s.scrollLeft=gate?0:s.scrollLeft+b.left+b.width/2-innerWidth/2
        }""",at_gate)
        if w==390:
            page.clock.run_for(200+(level-1)*3000 if at_gate else (7000 if movie else 9500))
            if movie:
                for i in range(60):
                    page.clock.run_for(50)
                    page.evaluate('t=>framesAtGate.forEach(a=>a.currentTime=t)',i*50+(level-1)*3000)
                    video.stdin.write(page.screenshot())
            else:
                page.screenshot(path=out/(name+'.png'))
        else:
            page.wait_for_timeout(100)
    if kind=='drinks' and not movie:
        capture(gate,True)
    if movie and gates:
        capture(gate,True)
    else:
        capture(key)
    if not movie:
        for mirror in (False,True):
            if mirror:
                scene.evaluate("""async (panel,stand)=>{
                  const {standScene}=await import('/pixel-zoo.js');
                  panel.innerHTML=standScene({...stand,design:'alternative'});
                  await panel.querySelector('img').decode();
                }""",fixture["stands"][0])
            assert scene.evaluate("""(panel,mirror)=>{
              const img=panel.querySelector('img'),rect=n=>n.getBoundingClientRect();
              const stand=rect(panel), art=rect(img), pen=rect(document.querySelector('.pixel-beaver')),
                    path=rect(document.querySelector('.pixel-path'));
              return img.naturalWidth>0 && art.left>=pen.right && art.right<=stand.right &&
                Math.abs(art.bottom-path.top)<1 && Math.abs(stand.width-
                (20+10*Number(panel.dataset.standLevel))*Math.min(innerWidth*.01,innerHeight*.0072,7))<1 &&
                (getComputedStyle(img).transform.startsWith('matrix(-1')===mirror);
            }""",mirror)
            if mirror and w==390:
                page.screenshot(path=out/(key+'-mirror.png'))
        assert before==page.evaluate(geometry)
        await_build=page.evaluate("""async z=>{
          const {gastronomyBuildPage}=await import('/gastronomy-page.js');
          const {queuePoint,laneY,throughLane}=await import('/visitor-motion.js');
          const box=document.createElement('section');
          box.innerHTML=gastronomyBuildPage(z);
          document.body.append(box);
          const thumbs=[...box.querySelectorAll('.shop-thumb img')];
          await Promise.all(thumbs.map(img=>img.decode()));
          const ok=thumbs.every(img=>img.naturalWidth && img.width && img.height);
          box.remove();
          return ok && thumbs.length===2 && [0,1,2].every(i=>{
            const point=queuePoint({ahead:Array(i).fill({finish:1000})},0);
            return point.dx===0 && point.y===laneY(i)
          }) && [3,4].every(i=>throughLane(i,1,0,[{left:-20,right:20}],1)===laneY(i));
        }""",fixture)
        assert await_build
    assert not errors,errors
    print(w,h,gate if gates else key,flush=True)
    page.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    if movie:
        video=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','20','-i','-',
            '-an','-vcodec','libx264','-threads','2','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',
            str(out/'Zoo-Kassen-und-Staende.mp4')],stdin=subprocess.PIPE)
    try:
        for w,h in [(390,844),(320,640),(430,932),(844,390),(1280,800)]:
            for series in (['gate','drinks','food'] if movie else ['drinks','food']):
                gates=series=='gate'
                for level,gate in enumerate(('lion','fox','meerkat'),1):
                    preview(browser,w,h,'drinks' if gates else series,level,gate)
            if movie or '--quick' in sys.argv: break
    finally:
        if movie:
            video.stdin.close()
            assert video.wait()==0
        browser.close()
