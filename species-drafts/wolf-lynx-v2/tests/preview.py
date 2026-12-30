"""Generate visual comparison screenshots using current CSS, final assets and real visitor atlas.
These are fixture previews, not full PWA or physical-mobile tests."""
from pathlib import Path
import json, os, shutil
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
P=ROOT/'tests/browser-preview'
P.mkdir(exist_ok=True)
project=Path(os.environ.get('MEINZOO_ROOT',ROOT.parent.parent))
(P/'assets').mkdir(exist_ok=True)
shutil.copyfile(project/'style.css',P/'style.css')
for filename in ('pixel-horizon.webp','pixel-midground.webp','pixel-path.webp','pixel-visitor-atlas.webp','pixel-visitor-child-berry.webp'):
    shutil.copyfile(project/'assets'/filename,P/'assets'/filename)
for kind in ('wolf','lynx'):
    s=ROOT/'species'/kind
    h=json.loads((s/'habitat.json').read_text())
    scene='../../species/'+kind+'/images/habitat.webp'
    assets=s/'images'
    # Five positions similar depth so relative size is visually testable.
    variants=[('animation.webp',36,62,20),('albino-animation.webp',56,62,20),
      (kind+'-w-animation.webp',20,73,20),(kind+'-cub-animation.webp',72,72,20),
      (kind+'-cub-albino-animation.webp',88,72,20)]
    residents=[]
    for f,x,y,frame in variants:
      if not (assets/f).exists():continue
      depth=.82+(y-48)*.0045
      residents.append(f'<span class="pixel-resident" style="--x:{x}%;--y:{y}%;--depth-scale:{depth};--age-scale:1;--facing:1;--animal-column:{frame%4};--animal-row:{frame//4};z-index:{y*10}"><span class="pixel-sprite pixel-animal" style="--animal-atlas:url(../../species/{kind}/images/{f})"></span></span>')
    css=(s/'style.css').read_text()
    markup=f'''<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="style.css">
<style>{css}\nbody{{margin:0}}.pixel-zoo{{height:calc(100dvh - 155px)}}.test-top{{height:95px;background:#f8f2d9}}.test-bottom{{height:60px;background:#f8f2d9}}</style>
<body><div class="test-top"></div><div class="pixel-zoo"><div class="pixel-backdrop"></div><div class="pixel-midground"></div><div class="pixel-scroll"><div class="pixel-track"><div class="pixel-panels"><div class="pixel-panel pixel-{kind}"><span class="pixel-art pixel-habitat" data-habitat-kind="{kind}" style="--glass-top:{h['glassTop']}%;--resident-width:{h['residentWidth']}%">
<img class="pixel-painting habitat-background" src="{scene}">{''.join(residents)}<img class="pixel-painting habitat-glass" src="{scene}"></span></div></div><div class="pixel-path"></div><div class="visitor-layer"><span class="sim-visitor" style="left:160px;top:3px"></span><span class="sim-visitor" data-look="child-berry" style="left:235px;top:28px;scale:.63;transform-origin:top left"></span></div></div></div></div><div class="test-bottom"></div></body>'''
    f=P/(kind+'.html');f.write_text(markup)
    with sync_playwright() as pw:
      browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--allow-file-access-from-files'])
      for w,hgt in ((390,844),(360,800),(430,932)):
        page=browser.new_page(viewport={'width':w,'height':hgt})
        page.goto(f.as_uri());page.wait_for_timeout(200)
        page.evaluate("document.querySelector('.pixel-scroll').scrollLeft=50")
        page.screenshot(path=str(P/f'{kind}-{w}x{hgt}.png'))
        sizes=page.locator('.pixel-resident').evaluate_all('(rs)=>rs.map(r=>[r.getBoundingClientRect().width,r.getBoundingClientRect().height])')
        visitor=page.locator('.sim-visitor').first.bounding_box()
        sceneSize=page.locator('.pixel-habitat').bounding_box()
        print(kind,w,hgt,'habitat',sceneSize,'resident frames',sizes,'visitor',visitor)
        page.close()
      browser.close()
