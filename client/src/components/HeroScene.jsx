import { useEffect, useRef } from 'react'

// Сцена героя лендинга: слои с разной глубиной, как в параллакс-плакате.
// Сзади свет и косой луч, потом крупное «Askesis», перед ним атлет (вырезка
// из прежнего фото), спереди каменные глыбы из логотипа. При прокрутке
// дальние слои отстают сильнее, ближние почти не отстают, глыбы уходят
// быстрее страницы — так появляется глубина.
//
// Двигается только transform, значение прокрутки пишется одной переменной
// --scene-y на секцию раз в кадр. Слушатель прокрутки живёт, только пока
// герой на экране. При prefers-reduced-motion сцена неподвижна.
export default function HeroScene() {
  const ref = useRef(null)

  useEffect(() => {
    const scene = ref.current
    const host = scene?.parentElement
    if (!host) return undefined
    const media = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
    if (media?.matches) return undefined

    let frame = 0
    const update = () => {
      frame = 0
      const top = host.getBoundingClientRect().top
      const y = Math.max(0, Math.min(-top, host.offsetHeight))
      host.style.setProperty('--scene-y', String(Math.round(y)))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    let listening = false
    const listen = (on) => {
      if (on === listening) return
      listening = on
      if (on) {
        window.addEventListener('scroll', onScroll, { passive: true })
        onScroll()
      } else {
        window.removeEventListener('scroll', onScroll)
      }
    }

    const observer = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => listen(entry.isIntersecting))
      : null
    if (observer) observer.observe(host)
    else listen(true)

    return () => {
      observer?.disconnect()
      listen(false)
      if (frame) cancelAnimationFrame(frame)
      host.style.removeProperty('--scene-y')
    }
  }, [])

  return (
    <div className="hero-scene" ref={ref} aria-hidden="true">
      <div className="hero-scene__layer hero-scene__sky" style={{ '--depth': 0.55 }} />
      <div className="hero-scene__layer hero-scene__word" style={{ '--depth': 0.36 }}>
        <span>Askesis</span>
      </div>
      <div className="hero-scene__layer hero-scene__athlete" style={{ '--depth': 0.14 }}>
        <img className="hero-scene__photo" src="/hero-athlete.webp" alt="" width="1717" height="916" decoding="async" fetchPriority="high" />
        {/* Тема «Монохром»: вместо фото низкополигональная статуя (рендер
            модели персонажа, scripts/blender/statue.py). В остальных темах
            картинка скрыта и благодаря loading="lazy" не загружается. */}
        <img className="hero-scene__statue" src="/statue/torso.webp" alt="" width="840" height="1050" decoding="async" loading="lazy" />
      </div>
      <div className="hero-scene__layer hero-scene__rocks" style={{ '--depth': -0.12 }}>
        <svg viewBox="0 0 1440 220" preserveAspectRatio="none">
          <path className="hero-scene__rock hero-scene__rock--far" d="M0 220V132l70-26 64 30 92-58 58 44 120-22 66 36 104-50 82 40 96-18 70 34 118-56 74 46 98-20 86 38 106-44 66 28 70-18v124z" />
          <path className="hero-scene__rock" d="M0 162L96 124 136 146 254 100 288 140 438 146 490 116 612 166 672 152 782 186 874 138 920 160 1054 134 1142 180 1218 156 1284 174 1366 142 1440 172V220H0z" />
          {/* Свет падает слева сверху: подсвечены грани, обращённые к нему. */}
          <path className="hero-scene__edge" d="M0 162L96 124M136 146L254 100M438 146L490 116M782 186L874 138M920 160L1054 134M1284 174L1366 142" />
        </svg>
      </div>
    </div>
  )
}
