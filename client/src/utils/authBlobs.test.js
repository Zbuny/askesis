import { describe, it, expect } from 'vitest'
import { makeBlobs, blobPoints, shadeBlobs, BLOB_COUNT } from './authBlobs.js'

function render(pts, w, h, mode) {
  const data = new Uint8ClampedArray(w * h * 4)
  shadeBlobs(data, w, h, pts, mode)
  return (x, y) => Array.from(data.slice((y * w + x) * 4, (y * w + x) * 4 + 4))
}

describe('blobPoints', () => {
  it('одна точка на каплю и ещё одна под курсором', () => {
    const blobs = makeBlobs(1)
    expect(blobPoints(blobs, 0, 100, 60)).toHaveLength(BLOB_COUNT)
    expect(blobPoints(blobs, 0, 100, 60, { pointer: { x: 0.5, y: 0.5 } })).toHaveLength(BLOB_COUNT + 1)
  })

  it('на широкой сцене капли справа от формы', () => {
    const pts = blobPoints(makeBlobs(0), 0, 200, 120)
    const meanX = pts.reduce((s, p) => s + p[0], 0) / pts.length
    expect(meanX).toBeGreaterThan(100)
  })

  it('капли движутся со временем', () => {
    const blobs = makeBlobs(0)
    expect(blobPoints(blobs, 5, 100, 60)[0]).not.toEqual(blobPoints(blobs, 0, 100, 60)[0])
  })
})

describe('shadeBlobs', () => {
  const pts = [[20, 20, 64]]

  it('внутри капли непрозрачно, вдали пусто', () => {
    const px = render(pts, 40, 40, 'stone')
    expect(px(20, 20)[3]).toBe(255)
    expect(px(0, 0)[3]).toBe(0)
  })

  it('сверху слева капля светлее, чем снизу справа', () => {
    const px = render(pts, 40, 40, 'stone')
    expect(px(17, 17)[0]).toBeGreaterThan(px(23, 23)[0])
  })

  it('в киберпанке только цвета янтарной палитры', () => {
    const px = render(pts, 40, 40, 'amber')
    const allowed = ['58,36,6', '168,109,16', '255,182,39', '255,224,138']
    for (let y = 14; y < 27; y++) {
      for (let x = 14; x < 27; x++) {
        const [r, g, b, a] = px(x, y)
        if (a) expect(allowed).toContain(`${r},${g},${b}`)
      }
    }
  })
})
