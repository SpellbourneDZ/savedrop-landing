import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { GlassButton } from './components/liquid-glass/glass-button'
import { GlassTabs } from './components/liquid-glass/glass-tabs'
import { alignInitialSection } from './motion.js'
import { GameCarousel } from './GameCarousel'

import('./clouds.js').catch(() => document.documentElement.classList.remove('dynamic-sky'))
if (document.querySelector('.orbit')) import('./hardware.js').then(({startHardware}) => startHardware())
  .catch(() => document.documentElement.classList.remove('dynamic-models'))

const icons = {
  star: <path fill="currentColor" strokeWidth="1.5" d="m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z"/>,
  moon: <path d="M20.9 13.3A9 9 0 0 1 10.7 3.1a9 9 0 1 0 10.2 10.2Z"/>,
  sun: <><circle cx="12" cy="12" r="4.25"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41m0-14.14-1.41 1.41M6.34 17.66l-1.41 1.41"/></>,
  windows: <path fill="currentColor" stroke="none" d="M2 2h9.3v9.3H2zM12.7 2H22v9.3h-9.3zM2 12.7h9.3V22H2zM12.7 12.7H22V22h-9.3z"/>,
  github: <path fill="currentColor" stroke="none" d="M12 .7a11.5 11.5 0 0 0-3.63 22.41c.58.11.79-.25.79-.55v-2.14c-3.2.69-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.02 1.76 2.69 1.25 3.35.95.1-.74.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05a4.47 4.47 0 0 1 1.19 3.1c0 4.42-2.7 5.39-5.26 5.68.42.36.78 1.06.78 2.13v3.16c0 .3.21.67.79.55A11.5 11.5 0 0 0 12 .7Z"/>,
}
const Icon = ({name}) => <svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>

function ThemeSwitch() {
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'))
  const label = dark ? 'Включить светлую тему' : 'Включить тёмную тему'
  function toggle(event) {
    const next = !dark
    const root = document.documentElement
    const apply = () => {
      root.classList.toggle('dark', next)
      document.querySelector('meta[name="theme-color"]').content = next ? '#091326' : '#a9d8ff'
      try { localStorage.setItem('savedrop-theme', next ? 'dark' : 'light') } catch {}
      flushSync(() => setDark(next))
    }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply()
      return
    }
    const box = event.currentTarget.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth-x), Math.max(y, innerHeight-y))
    root.style.setProperty('--origin-x', x + 'px')
    root.style.setProperty('--origin-y', y + 'px')
    // Непрозрачная часть маски должна дойти до самого дальнего угла.
    root.style.setProperty('--reveal-size', Math.ceil(radius * 2 / .72) + 'px')
    document.startViewTransition(apply)
  }
  return <GlassButton aria-label={label} title={label} onClick={toggle} tempo="quick">
    <Icon key={dark ? 'sun' : 'moon'} name={dark ? 'sun' : 'moon'}/>
  </GlassButton>
}
createRoot(document.getElementById('theme')).render(<ThemeSwitch/>)

for (const slot of document.querySelectorAll('.download-slot, #repository')) {
  const repo = slot.id === 'repository'
  const {href, textContent} = slot.querySelector('a')
  createRoot(slot).render(
    <GlassButton asChild size={repo ? 'md' : 'xl'} material={repo ? 'clear' : 'tinted'}
      className={repo ? 'git-link' : 'download'} icon={<Icon name={repo ? 'github' : 'windows'} />} iconPosition="start">
      <a href={href} aria-label={repo ? 'GitHub' : undefined}>{repo ? <span className="git-name">GitHub</span> : textContent}</a>
    </GlassButton>
  )
}

const steps = [
  {value:'save', label:'Сохранить', title:'Сохрани настройки игр',
   text:'Закрой игры и выбери их в SaveDrop. Нажми «Сохранить в облако» и придумай код или выбери «Сохранить архив», чтобы получить ZIP'},
  {value:'load', label:'Загрузить', title:'Примени настройки на другом ПК',
   text:'Запусти игру один раз и закрой её. В SaveDrop на вкладке «Загрузить» введи код или открой ZIP. Выбери игру и нажми «Применить настройки»'},
  {value:'restore', label:'Вернуть', title:'Верни прежние настройки',
   text:'После матча в клубе или у друга закрой игру. На вкладке «Загрузить» нажми «Вернуть прежние настройки», проверь список игр и выбери «Восстановить»'}
]

function Showcase() {
  const [step, setStep] = useState('save')
  const current = steps.find(item => item.value === step)
  return <>
    <div className="frame">
      {steps.map(item => <img key={item.value} width="2192" height="1460" src={'/assets/'+item.value+'-1.3.2.webp'}
        alt={item.title} aria-hidden={item !== current} className={item===current?'selected':''}/>)}
    </div>
    <div className="guide">
      <GlassTabs aria-label="Этап переноса настроек" size="lg" className="steps"
        options={steps} value={step} onValueChange={setStep}/>
      <div className="caption" aria-live="polite" aria-atomic="true">
        <div key={step}><h3>{current.title}</h3><p>{current.text}</p></div>
      </div>
    </div>
  </>
}

function StarCount({href}) {
  const [count, setCount] = useState(null)
  useEffect(() => {
    const url = 'https://api.github.com/repos' + new URL(href).pathname
    let pending = false
    async function refresh(event) {
      if (document.hidden || pending) return
      pending = true
      try {
        const response = await fetch(url, {
          credentials: 'omit', referrerPolicy: 'no-referrer',
          cache: event?.type === 'visibilitychange' ? 'no-cache' : 'default',
          signal: AbortSignal.timeout(6000)
        })
        const value = response.ok ? (await response.json()).stargazers_count : null
        setCount(Number.isSafeInteger(value) && value >= 0 ? value : null)
      } catch {
        setCount(null)
      } finally {
        pending = false
      }
    }
    refresh()
    // Revalidate when the visitor returns from GitHub after starring the repo.
    document.addEventListener('visibilitychange', refresh)
    const timer = setInterval(refresh, 5 * 60 * 1000)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      clearInterval(timer)
    }
  }, [href])
  if (count === null) return null
  return <span className="star-count">
    <span className="sr-only">Звёзд на GitHub </span>
    <Icon name="star"/>{count.toLocaleString('ru-RU')}
  </span>
}

const features = [
  {value:'keys', title:'Клавиатура и мышь', short:'Клавиши',
   text:'Сохрани назначения клавиш, боковых кнопок мыши и колеса прокрутки. Настройки геймпада останутся без изменений'},
  {value:'aim', title:'Чувствительность и прицел', short:'Прицел',
   text:'Перенеси чувствительность мыши и настройки прицела. В PUBG можно сохранить чувствительность отдельно для каждого прицела'},
  {value:'sound', title:'Звук и интерфейс', short:'Звук',
   text:'Перенеси громкость игры и голосового чата, масштаб интерфейса и подсказки. Выбор микрофона и наушников не изменится'},
  {value:'screen', title:'Графика и экран', short:'Графика',
   text:'Чтобы перенести разрешение, качество графики и поле зрения, сними флажок «Оставить графику этого ПК»'}
]
const categories = features.map(({value, title, short}) => ({
  value, 'aria-label': title,
  label: <><span className="long-label">{title}</span><span className="short-label">{short}</span></>
}))

function Explore() {
  React.useLayoutEffect(alignInitialSection, [])
  const [active, select] = useState('keys')
  return <div className="scene">
    <div className="scene-art" aria-hidden="true" data-glass-skip>
      {features.map(({value}) => <img key={value} alt="" width="1920" height="1280"
        className={value === active ? 'selected' : ''} loading="lazy"
        src={'/assets/settings/'+value+'.webp'}
        srcSet={'/assets/settings/'+value+'-sm.webp 900w, /assets/settings/'+value+'.webp 1920w'}
        sizes="(max-width: 1020px) 92vw, (max-width: 1280px) 86vw, 1080px"/>)}
    </div>
    <div className="scene-info">
      <div className="scene-copy" aria-live="polite" aria-atomic="true">
        {features.map(({value, text}) =>
          <p key={value} aria-hidden={active !== value}>{text}</p>
        )}
      </div>
      <GlassTabs className="categories" size="lg" aria-label="Что переносится"
        options={categories} value={active} onValueChange={select}/>
    </div>
  </div>
}

const showcase = document.getElementById('showcase')
if (showcase) {
  createRoot(showcase).render(<Showcase/>)
  createRoot(document.getElementById('explore')).render(<Explore/>)
  const gameRoot = document.getElementById('game-carousel')
  const games = Array.from(gameRoot.querySelectorAll('.game-cover img'), img => ({
    href: img.closest('a').href, src: img.src, title: img.alt,
    width: img.getAttribute('width'), height: img.getAttribute('height')
  }))
  createRoot(gameRoot).render(<GameCarousel items={games}/>)

  const star = document.getElementById('star')
  const starLink = star.querySelector('a')
  createRoot(star).render(
    <GlassButton asChild size="xl" className="star-link" icon={<Icon name="github"/>} iconPosition="start">
      <a href={starLink.href} target={starLink.target} rel={starLink.rel}>
        {starLink.textContent}<StarCount href={starLink.href}/>
      </a>
    </GlassButton>
  )
}
