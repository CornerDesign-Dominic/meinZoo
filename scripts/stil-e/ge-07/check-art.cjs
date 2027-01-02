const sharp = require('sharp')
const assert = require('node:assert/strict')
const { readdirSync } = require('node:fs')
const { join } = require('node:path')
const art = join(__dirname, 'art')

// Measure the visible silhouette, ignoring translucent edge pixels.
function bounds(data, index) {
  const x = index % 4 * 56, y = Math.floor(index / 4) * 80
  let top = 80, bottom = -1, left = 56, right = -1
  for (let j = 0; j < 80; j++) for (let i = 0; i < 56; i++) {
    if (data[((y+j)*224+x+i)*4+3] < 128) continue
    top = Math.min(top, j)
    bottom = Math.max(bottom, j)
    left = Math.min(left, i)
    right = Math.max(right, i)
  }
  return [top, bottom, left, right]
}

async function check() {
  const files = readdirSync(art)
  assert.equal(files.length, 19)
  let frames = 0
  for (const file of files) {
    const source = sharp(join(__dirname, '../../../assets', file))
    const preview = sharp(join(art, file))
    const size = async image => {
      const {width,height} = await image.metadata()
      return [width,height]
    }
    assert.deepEqual(await size(preview), await size(source),file)
    if (!file.startsWith('pixel-visitor-')) continue
    const [a,b] = await Promise.all([source,preview].map(s=>s.ensureAlpha().raw().toBuffer()))
    for(let i=0;i<16;i++){
      const expected = bounds(a,i), actual = bounds(b,i)
      if (expected[1]>=0) frames++
      assert.deepEqual(actual, expected, file+" frame "+i)
    }
  }
  assert.equal(frames,130)
  console.log(files.length, 'files,',frames,'occupied visitor cells')
}
check().catch(e=>{ console.error(e);process.exitCode=1 })
