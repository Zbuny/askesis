import { useEffect, useRef } from 'react'
import { useTheme } from '../context/ThemeContext.jsx'
import { makeBlobs, blobPoints, shadeBlobs } from '../utils/authBlobs.js'

// Живой фон страниц входа: сливающиеся капли (математика в utils/authBlobs.js).
//
// Бережём телефон: поле считается на сетке в 4 (в киберпанке 6) раз мельче
// экрана, кадр не чаще ~30 в секунду, цикл стоит, пока вкладка в фоне или
// сцена вне экрана. При prefers-reduced-motion рисуем один неподвижный кадр.

const FRAME_MS = 33
const NARROW_PX = 640

export default function AuthScene() {
  const { theme } = useTheme()
  const canvasRef = useRef(null)
  const cyber = theme === 'cyber'

  useEffect(() => {
    const canvas = canvasRef.current
    const root = canvas?.parentElement
    const ctx = canvas?.getContext?.('2d')
    if (!root || !ctx) return undefined

    const media = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
    let reduced = Boolean(media?.matches)
    const step = cyber ? 6 : 4
    const mode = cyber ? 'amber' : theme === 'mono' ? 'silver' : 'stone'
    const blobs = makeBlobs(Math.random() * 100)
    const start = performance.now()
    let w = 0
    let h = 0
    let narrow = false
    let image = null
    let pointer = null
    let visible = true
    let raf = 0
    let last = 0

    function draw(now) {
      if (!image) return
      const pts = blobPoints(blobs, (now - start) / 1000, w, h, { narrow, pointer })
      shadeBlobs(image.data, w, h, pts, mode)
      ctx.putImageData(image, 0, 0)
    }

    function resize() {
      const rect = root.getBoundingClientRect()
      w = Math.max(8, Math.round(rect.width / step))
      h = Math.max(8, Math.round(rect.height / step))
      narrow = rect.width < NARROW_PX
      canvas.width = w
      canvas.height = h
      image = ctx.createImageData(w, h)
      draw(last || start)
    }

    function loop(now) {
      raf = 0
      if (reduced || !visible || document.hidden) return
      if (now - last >= FRAME_MS) {
        last = now
        draw(now)
      }
      raf = requestAnimationFrame(loop)
    }

    function kick() {
      if (!raf && !reduced && visible && !document.hidden) raf = requestAnimationFrame(loop)
    }

    function onMotionChange() {
      reduced = media.matches
      if (reduced) draw(last || start)
      kick()
    }

    // Капля под курсором — только для мыши: на телефоне палец и так закрывает
    // экран, а лишний пересчёт при каждом касании ни к чему.
    function onPointerMove(event) {
      if (event.pointerType !== 'mouse') return
      const rect = root.getBoundingClientRect()
      pointer = { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height }
      if (reduced) draw(last || start)
    }

    function onPointerLeave() {
      pointer = null
      if (reduced) draw(last || start)
    }

    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
    resizeObserver?.observe(root)
    const intersection = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        kick()
      })
      : null
    intersection?.observe(root)
    document.addEventListener('visibilitychange', kick)
    media?.addEventListener?.('change', onMotionChange)
    root.addEventListener('pointermove', onPointerMove)
    root.addEventListener('pointerleave', onPointerLeave)
    resize()
    kick()

    return () => {
      if (raf) cancelAnimationFrame(raf)
      resizeObserver?.disconnect()
      intersection?.disconnect()
      document.removeEventListener('visibilitychange', kick)
      media?.removeEventListener?.('change', onMotionChange)
      root.removeEventListener('pointermove', onPointerMove)
      root.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [cyber, theme])

  return <canvas ref={canvasRef} className="auth__scene" aria-hidden="true" />
}
