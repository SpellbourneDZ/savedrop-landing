import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GlassButton } from './components/liquid-glass/glass-button'
import './game-carousel.css'

// Keep one complete copy on either side so the selected cover is always centered.
function NativeStrip({ items, active, onChange, controls, paused }) {
  const scroller = useRef(null)
  const count = items.length
  const index = useRef(count + active)
  const resume = useRef(0)

  useLayoutEffect(() => {
    const row = scroller.current
    const center = i => {
      index.current = i
      row.scrollLeft = row.children[i].offsetLeft - (row.clientWidth - row.children[i].offsetWidth) / 2
      onChange(i % count)
    }
    const move = delta => {
      resume.current = performance.now() + 1500
      center(count + (index.current + delta) % count)
    }
    controls.current = {move}
    const resize = new ResizeObserver(() => center(index.current))
    resize.observe(row)
    center(index.current)
    return () => {
      resize.disconnect()
      controls.current = null
    }
  }, [controls, count, onChange])

  useEffect(() => {
    if (paused || reducedMotion.matches) return
    const row = scroller.current
    let frame, last, fraction = 0
    function advance(now) {
      if (now > resume.current && last && !row.matches(':active')) {
        fraction += options.speed * Math.min(now - last, 50) / 1000
        const dx = Math.floor(fraction)
        fraction -= dx
        if (dx) row.scrollLeft += dx
      }
      last = now
      frame = requestAnimationFrame(advance)
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting) frame = requestAnimationFrame(advance)
    })
    observer.observe(row)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [paused])

  function scroll() {
    const row = scroller.current
    const middle = row.scrollLeft + row.clientWidth / 2
    const cycle = row.children[count].offsetLeft - row.children[0].offsetLeft
    if (middle < cycle / 2) row.scrollLeft += cycle
    if (middle >= 2.5 * cycle) row.scrollLeft -= cycle
    const x = row.scrollLeft + row.clientWidth / 2
    const i = Array.from(row.children).findIndex(el => x < el.offsetLeft + el.offsetWidth + options.gap / 2)
    if (i < 0 || i === index.current) return
    index.current = i
    onChange(i % count)
  }

  return <div ref={scroller} className="game-strip" tabIndex={0}
    aria-label="Обложки игр. Листай стрелками, Enter откроет инструкцию в новой вкладке"
    role="group" onScroll={scroll} onKeyDown={e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        if (!e.repeat) scroller.current.children[index.current].click()
        return
      }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      controls.current.move(e.key === 'ArrowLeft' ? -1 : 1)
    }}>
    {[...items, ...items, ...items].map(({src, title, width, height, href}, i) =>
      <a key={i} className="game-cover" href={href} target="_blank" rel="noopener noreferrer"
        draggable="false" tabIndex={-1} aria-hidden={i < count || i >= 2 * count}
        aria-label={`Настройки ${title} в новой вкладке`} data-current={i % count === active || undefined}>
        <img src={src} width={width} height={height} alt={title} draggable="false" />
      </a>)}
  </div>
}

function Arrow({ direction, move }) {
  const previous = direction === -1
  return <GlassButton className="game-arrow" material="clear" tempo="quick"
    aria-label={previous ? 'Предыдущая игра' : 'Следующая игра'} onClick={() => move(direction)}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={previous ? 'M20 12H4m7-7-7 7 7 7' : 'M4 12h16m-7-7 7 7-7 7'} />
    </svg>
  </GlassButton>
}

const options = {
  preset: 'liquid',
  intro: 'deal',
  fit: 'natural',
  cardHeight: 0.59,
  gap: 12,
  radius: 12,
  lensWidth: 1.36,
  lensHeight: 0.86,
  tilt: -8,
  roundness: 1,
  bend: 0.41,
  reach: 0.43,
  curl: 'twist',
  dispersion: 1.36,
  liquid: 0,
  followCursor: false,
  squeeze: 0.08,
  focusOnClick: false,
  autoplay: true,
  speed: 30,
  captions: true,
  captureWheel: false
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

export function GameCarousel({ items }) {
  const viewport = useRef(null)
  const controls = useRef(null)
  const [active, setActive] = useState(0)
  const [Carousel, setCarousel] = useState(null)
  const [native, setNative] = useState(reducedMotion.matches)
  const [paused, setPaused] = useState(false)
  const fallback = useCallback(() => setNative(true), [])

  useEffect(() => {
    if (native) return
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      try {
        const { default: FlexCarousel } = await import('./components/FlexCarousel')
        setCarousel(() => FlexCarousel)
      } catch {
        fallback()
      }
    }, {rootMargin:'180px'})
    observer.observe(viewport.current)
    reducedMotion.addEventListener('change', fallback)
    return () => {
      observer.disconnect()
      reducedMotion.removeEventListener('change', fallback)
    }
  }, [native, fallback])

  const move = delta => controls.current?.move(delta)
  const game = items[active]
  return <div onFocus={e => setPaused(e.target.matches(':focus-visible'))} onBlur={() => setPaused(false)}>
    <div ref={viewport} className="game-stage" data-glass-skip>
      {native ? <>
        <NativeStrip items={items} active={active} onChange={setActive} controls={controls} paused={paused} />
        <div className="game-controls">
          <Arrow direction={-1} move={move} />
          <h3 aria-live={paused ? 'polite' : 'off'}>{game.title}</h3>
          <Arrow direction={1} move={move} />
        </div>
      </> : Carousel && <Carousel {...options} items={items} onUnavailable={fallback}
        autoplay={options.autoplay && !paused} onChange={setActive}
        onSelect={(_, item) => window.open(item.href, '_blank', 'noopener,noreferrer')} />}
    </div>
  </div>
}
