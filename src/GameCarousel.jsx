import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GlassButton } from './components/liquid-glass/glass-button'
import './game-carousel.css'

// Keep one complete copy on either side so the selected cover is always centered.
function NativeStrip({ items, active, onChange, controls }) {
  const scroller = useRef(null)
  const count = items.length
  const index = useRef(count + active)

  useLayoutEffect(() => {
    const row = scroller.current
    const center = i => {
      index.current = i
      row.scrollLeft = row.children[i].offsetLeft - (row.clientWidth - row.children[i].offsetWidth) / 2
      onChange(i % count)
    }
    const move = delta => center(count + (index.current + delta) % count)
    controls.current = {move}
    function wheel(event) {
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
      event.preventDefault()
      row.scrollBy({left: event.deltaY * (event.deltaMode ? 30 : 1)})
    }
    row.addEventListener('wheel', wheel, {passive:false})
    const resize = new ResizeObserver(() => center(index.current))
    resize.observe(row)
    center(index.current)
    return () => {
      resize.disconnect()
      row.removeEventListener('wheel', wheel)
      controls.current = null
    }
  }, [controls, count, onChange])

  function scroll() {
    const row = scroller.current
    const stride = (row.children[count].offsetLeft - row.children[0].offsetLeft) / count
    const middle = row.scrollLeft + row.clientWidth / 2
    const i = Math.round((middle - row.children[0].offsetWidth / 2) / stride)
    if (i < 0 || i >= 3 * count || i === index.current) return
    index.current = i
    onChange(i % count)
    if (i < count / 2 || i >= count * 2.5) controls.current.move(0)
  }

  return <div ref={scroller} className="game-strip" tabIndex={0} aria-label="Обложки игр"
    role="group" onScroll={scroll} onKeyDown={e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      controls.current.move(e.key === 'ArrowLeft' ? -1 : 1)
    }}>
    {[...items, ...items, ...items].map(({src, title}, i) =>
      <button key={i} type="button" tabIndex={-1} aria-hidden={i < count || i >= 2 * count}
        onClick={() => controls.current.move(i - index.current)}>
        <img src={src} alt={title} draggable="false" />
      </button>)}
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
  fit: 'portrait',
  cardHeight: 0.54,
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
  interval: 2,
  captions: true,
  captureWheel: true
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

  useEffect(() => {
    if (!native || paused || reducedMotion.matches) return
    const timer = setInterval(() => {
      if (document.hidden || reducedMotion.matches) return
      const {top, bottom} = viewport.current.getBoundingClientRect()
      if (bottom > 0 && top < innerHeight) controls.current?.move(1)
    }, options.interval * 1000)
    return () => clearInterval(timer)
  }, [native, paused])

  const move = delta => controls.current?.move(delta)
  const game = items[active]
  return <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
    onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <div ref={viewport} className="game-stage" data-glass-skip>
      {native ? <>
        <NativeStrip items={items} active={active} onChange={setActive} controls={controls} />
        <div className="game-controls">
          <Arrow direction={-1} move={move} />
          <h3 aria-live={paused ? 'polite' : 'off'}>{game.title}</h3>
          <Arrow direction={1} move={move} />
        </div>
      </> : Carousel && <Carousel {...options} items={items} onUnavailable={fallback}
        autoplay={options.autoplay && !paused} onChange={setActive} />}
    </div>
  </div>
}
