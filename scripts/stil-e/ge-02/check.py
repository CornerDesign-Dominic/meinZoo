"""Render GE-02 in isolated Chromium, using GE-01's synthetic visitor family."""
import os
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent))
from preview import serve, origin

dest = Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/meinzoo-ge02')
dest.mkdir(parents=True,exist_ok=True)
fixture = subprocess.check_output(['node',here.parent/'fixture.mjs','5'], text=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width,height in [(320,640),(360,800),(390,844),(430,932),(844,390),(1280,800)]:
        page=browser.new_page(viewport=dict(width=width,height=height),has_touch=True,
                              is_mobile=width<1000,service_workers='block')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',serve)
        page.goto(origin+'/scripts/stil-e/ge-02/index.html')
        assert page.locator('.swatch i').count()==38
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert page.locator('.e-piece').count()==5
        ratios=page.evaluate("""()=>{
          function light(rgb){
            const [r,g,b]=rgb.match(/[0-9]+/g).map(c=>c/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
            return .2126*r+.7152*g+.0722*b;
          }
          return [...document.querySelectorAll('.e-sign span,.e-button')].map(el=>{
            const s=getComputedStyle(el);
            return (light(s.backgroundColor)+.05)/(light(s.color)+.05);
          });
        }""")
        assert min(ratios)>=4.5,ratios
        if width==390:
            print('contrast', [round(r,2) for r in ratios])
        if width in (320,390):
            page.screenshot(path=dest/f'controls-{width}.png',full_page=True)
        assert not page.locator('button:disabled, [aria-pressed], #examples [aria-current]').count()
        page.keyboard.press('Tab')
        assert page.evaluate("document.activeElement.matches('.e-sign:focus-visible')")
        page.keyboard.press('Space')
        assert page.locator('dialog[open] h2').inner_text()=='Bibergehege'
        page.keyboard.press('Escape')
        page.locator('#book').tap()
        assert page.locator('dialog[open] h2').inner_text()=='Aufgabenbuch'
        page.locator('dialog button').tap()
        for button in page.locator('nav button').all():
            bounds=button.bounding_box()
            assert min(bounds['width'],bounds['height'])>=44
            button.tap()
            assert page.locator('[aria-current]').count()==1
            assert button.get_attribute('aria-current')=='page'
        page.add_init_script('window.fixture='+fixture+';let seed=216;Math.random=()=>(seed=seed*16807%2147483647)/2147483647;')
        page.goto(origin+'/index.html')
        habitat=page.locator('.pixel-beaver .pixel-habitat')
        habitat.wait_for(timeout=5000)
        habitat.evaluate("h=>h.closest('.pixel-scroll').scrollLeft+=h.getBoundingClientRect().x+h.offsetWidth/2-innerWidth/2")
        page.wait_for_function("document.querySelector('.habitat-background')?.naturalWidth && document.querySelector('.sim-visitor')")
        before=habitat.bounding_box()
        for css in ['palette.css','parts.css']:
            page.add_style_tag(path=here/css)
        page.add_script_tag(path=here/'parts.js')
        page.evaluate('applyScene()')
        page.wait_for_timeout(450)
        after=habitat.bounding_box()
        assert all(abs(before[k]-after[k])<1 for k in ['width','height']), (before,after)
        for el in page.locator('.e-piece').all():
            box=el.bounding_box()
            assert box['x']>=0 and box['x']+box['width']<=width+1,box
        assert page.locator('nav [data-page="zoo"][aria-current="page"]').count()==1
        assert not page.locator('.e-piece:disabled,.e-symbol[aria-current],.e-sign[aria-current],.e-piece[aria-pressed]').count()
        book=page.locator('.pixel-task-button')
        box=book.bounding_box()
        assert box['width']==box['height']==56
        assert box['y']+56<=page.locator('.pixel-map-button').bounding_box()['y']
        assert book.locator('svg').evaluate("""svg=>{
          const b=svg.getBBox(),v=svg.viewBox.baseVal;
          const i=svg.getBoundingClientRect(),a=svg.parentNode.getBoundingClientRect();
          return b.x>=2 && b.y>=2 && b.x+b.width<=v.width-2 && b.y+b.height<=v.height-2 &&
            i.left>a.left && i.right<a.right && i.top>a.top && i.bottom<a.bottom;
        }""")
        if width==390:
            page.screenshot(path=dest/'scene.png')
        page.locator('.pixel-task-button').tap()
        page.locator('dialog[open]').wait_for(timeout=2500)
        page.keyboard.press('Escape')
        page.locator('dialog[open]').wait_for(state='hidden',timeout=2500)
        page.locator('.pixel-beaver .pixel-plaque').tap(timeout=2500)
        page.wait_for_function("location.hash.startsWith('#gehege-')",timeout=2500)
        assert not errors,errors
        print(width,height,round(after['width'],1),round(after['height'],1))
        page.close()
    browser.close()
