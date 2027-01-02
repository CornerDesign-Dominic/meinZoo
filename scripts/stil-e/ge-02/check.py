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
        assert page.locator('.e-piece').count()==9
        ratios=page.evaluate("""()=>{
          function light(rgb){
            const [r,g,b]=rgb.match(/[0-9]+/g).map(c=>c/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
            return .2126*r+.7152*g+.0722*b;
          }
          return [...document.querySelectorAll('.e-sign,.e-button')].map(el=>{
            const s=getComputedStyle(el);
            return (light(s.backgroundColor)+.05)/(light(s.color)+.05);
          });
        }""")
        assert min(ratios)>=4.5,ratios
        if width==390:
            print('contrast', [round(r,2) for r in ratios])
        if width in (320,390):
            page.screenshot(path=dest/f'controls-{width}.png',full_page=True)
        for row in page.locator('.row').all():
            boxes=[n.bounding_box() for n in row.locator('.e-piece').all()]
            assert all(a['x']+a['width']<=b['x'] for a,b in zip(boxes,boxes[1:]))
            assert all(min(b['width'],b['height'])>=44 for b in boxes[1:])
        assert page.locator('button:disabled').count()==2
        page.keyboard.press('Tab')
        assert page.evaluate("document.activeElement.matches('.e-symbol:focus-visible')")
        page.keyboard.press('Space')
        assert page.locator('.e-symbol').first.get_attribute('aria-pressed')=='true'
        page.locator('.e-button').first.tap()
        assert page.locator('.e-button').first.get_attribute('aria-pressed')=='false'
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
        if width==390:
            page.screenshot(path=dest/'scene.png')
        page.locator('.pixel-task-button').tap()
        page.locator('dialog[open]').wait_for(timeout=2500)
        assert not errors,errors
        print(width,height,round(after['width'],1),round(after['height'],1))
        page.close()
    browser.close()
