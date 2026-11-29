// Фон страниц входа: несколько капель медленно плывут и сливаются друг с
// другом (метаболы). Рисуем сами, без WebGL: поле считается на сетке в
// 4-6 раз мельче экрана, а canvas растягивается CSS. Это десятки тысяч точек
// на кадр, телефон тянет их без труда даже при 30 кадрах в секунду.
//
// Здесь только чистая математика: где капли в момент t и какого цвета
// каждый пиксель. Цикл кадров, паузы и размеры живут в AuthScene.jsx.

// Пентеликон: тень, тело, свет камня и шампань-блик.
const STONE = [
  [20, 18, 15],
  [62, 56, 47],
  [140, 128, 106],
  [232, 220, 196],
]
const CHAMPAGNE = [205, 184, 145]
// Монохром: тот же камень без тёплого оттенка, графит и серебро.
const SILVER = [
  [16, 16, 18],
  [54, 54, 58],
  [132, 133, 138],
  [236, 236, 238],
]

// Киберпанк: фон и четыре ступени янтаря. Ступени выбираются с упорядоченным
// растром (Байер 4×4), поэтому капли выглядят как на старом экране.
const AMBER = [
  [5, 5, 5],
  [58, 36, 6],
  [168, 109, 16],
  [255, 182, 39],
  [255, 224, 138],
]
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5)

export const BLOB_COUNT = 6

// Параметры капель: центр орбиты, размах, частоты и радиус в долях сцены.
// seed сдвигает фазы, чтобы два захода на страницу не были одинаковыми.
export function makeBlobs(seed = 0) {
  return Array.from({ length: BLOB_COUNT }, (_, i) => ({
    ax: 0.12 + (i % 3) * 0.05,
    ay: 0.14 + (i % 2) * 0.08,
    fx: 0.05 + i * 0.013,
    fy: 0.04 + i * 0.017,
    ph: seed + i * 1.7,
    cx: 0.62 + ((i * 37) % 30) / 100,
    cy: 0.2 + ((i * 53) % 70) / 100,
    r: 0.055 + ((i * 29) % 7) / 120,
  }))
}

// Положения капель в пикселях сетки: [x, y, r²]. На узком экране капли
// собираются в верхней части и крупнее, потому что форма стоит внизу.
// pointer ({ x, y } в долях сцены) добавляет каплю под курсором.
export function blobPoints(blobs, seconds, w, h, { narrow = false, pointer = null } = {}) {
  const unit = Math.min(w, h * 1.4)
  const tau = Math.PI * 2
  const pts = blobs.map((b) => {
    const cx = narrow ? 0.5 + (b.cx - 0.75) * 1.6 : b.cx
    const cy = narrow ? b.cy * 0.55 : b.cy
    return [
      (cx + Math.sin(seconds * b.fx * tau + b.ph) * b.ax) * w,
      (cy + Math.cos(seconds * b.fy * tau + b.ph * 1.3) * b.ay) * h,
      (b.r * (narrow ? 1.5 : 1) * unit) ** 2,
    ]
  })
  if (pointer) pts.push([pointer.x * w, pointer.y * h, (0.06 * unit) ** 2])
  return pts
}

function mix(a, b, t) {
  return a + (b - a) * t
}

// Заливает RGBA-буфер w×h. mode: 'stone' (Пентеликон), 'silver' (Монохром)
// или 'amber' (Киберпанк).
export function shadeBlobs(data, w, h, pts, mode = 'stone') {
  const unit = Math.min(w, h * 1.4)
  const amber = mode === 'amber'
  const stone = mode === 'silver' ? SILVER : STONE
  let k = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++, k += 4) {
      // Поле f = Σ r²/d² и его градиент (направлен от центров наружу).
      let f = 0
      let gx = 0
      let gy = 0
      for (let i = 0; i < pts.length; i++) {
        const dx = x - pts[i][0]
        const dy = y - pts[i][1]
        const d2 = dx * dx + dy * dy + 1
        const v = pts[i][2] / d2
        f += v
        gx += (v * dx) / d2
        gy += (v * dy) / d2
      }

      // Нормаль считаем по градиенту 1 - 1/f: в центре капля смотрит на
      // зрителя, к краю плавно загибается. Свет сверху слева.
      const q = (unit * 0.22) / (f * f)
      const nx = gx * q
      const ny = gy * q
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1)
      const diff = Math.max(0, (-0.55 * nx - 0.6 * ny + 0.58) * inv)
      const spec = Math.max(0, (-0.35 * nx - 0.45 * ny + 0.82) * inv) ** 28
      const edge = Math.min(1, Math.max(0, (f - 0.92) / 0.16))

      if (amber) {
        if (edge < 0.5) {
          data[k + 3] = 0
          continue
        }
        const v = diff * 0.9 + spec * 0.8 + BAYER[(y & 3) * 4 + (x & 3)] * 0.28
        const c = AMBER[Math.max(1, Math.min(4, Math.round(v * 4)))]
        data[k] = c[0]
        data[k + 1] = c[1]
        data[k + 2] = c[2]
        data[k + 3] = 255
        continue
      }

      const t = Math.min(1, diff * 1.1)
      const lo = t < 0.5 ? stone[0] : stone[1]
      const hi = t < 0.5 ? stone[1] : stone[2]
      const tt = t < 0.5 ? t * 2 : t * 2 - 1
      // Тонкая тёплая кромка по контуру.
      const rim = Math.max(0, 1 - Math.abs(f - 1.03) / 0.08) * 0.28
      for (let c = 0; c < 3; c++) {
        const base = mix(mix(lo[c], hi[c], tt), stone[3][c], spec)
        data[k + c] = mix(base, CHAMPAGNE[c], rim)
      }
      data[k + 3] = edge * 255
    }
  }
}
