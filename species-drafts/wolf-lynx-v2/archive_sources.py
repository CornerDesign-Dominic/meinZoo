"""Archive high-resolution source sheets in compact quality-95 WebP; alpha is retained.
Original ImageGen PNG files remain under art-sources locally. Archived WebPs
are retained in the draft branch to make later work reproducible and editable.
"""
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).parent
for png in (ROOT/'art-sources').glob('*.png'):
    dest=png.with_suffix('.webp')
    if dest.exists() and dest.stat().st_mtime>=png.stat().st_mtime:continue
    im=Image.open(png).convert('RGBA')
    im.save(dest,'WEBP',quality=95,method=6,exact=True)
    print(png.name,png.stat().st_size,'->',dest.stat().st_size)
