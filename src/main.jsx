import React, { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { GlassButton } from './components/liquid-glass/glass-button'
import { GlassTabs } from './components/liquid-glass/glass-tabs'
import { GlassAccordion, GlassAccordionItem, GlassAccordionTrigger, GlassAccordionContent } from './components/liquid-glass/glass-accordion'
import { alignInitialSection } from './motion.js'
import { GameCarousel } from './GameCarousel'

import('./clouds.js').catch(() => document.documentElement.classList.remove('dynamic-sky'))
import('./hardware.js').then(({startHardware}) => startHardware())
  .catch(() => document.documentElement.classList.remove('dynamic-models'))

const icons = {
  moon: <path d="M20.9 13.3A9 9 0 0 1 10.7 3.1a9 9 0 1 0 10.2 10.2Z"/>,
  sun: <><circle cx="12" cy="12" r="4.25"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41m0-14.14-1.41 1.41M6.34 17.66l-1.41 1.41"/></>,
  windows: <path fill="currentColor" stroke="none" d="M2 2h9.3v9.3H2zM12.7 2H22v9.3h-9.3zM2 12.7h9.3V22H2zM12.7 12.7H22V22h-9.3z"/>,
  github: <path fill="currentColor" stroke="none" d="M12 .7a11.5 11.5 0 0 0-3.63 22.41c.58.11.79-.25.79-.55v-2.14c-3.2.69-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.02 1.76 2.69 1.25 3.35.95.1-.74.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05a4.47 4.47 0 0 1 1.19 3.1c0 4.42-2.7 5.39-5.26 5.68.42.36.78 1.06.78 2.13v3.16c0 .3.21.67.79.55A11.5 11.5 0 0 0 12 .7Z"/>,
  play: <path fill="currentColor" d="M6.5 5.25Q6.5 3 8.5 4.2L20 11q1.6 1 0 2L8.5 19.8q-2 1.2-2-1.05Z"/>,
  zoom: <path d="M14 4h6v6M20 4l-7 7m-3 9H4v-6m0 6 7-7"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  keys: <><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M9 15h6"/></>,
  aim: <><circle cx="12" cy="12" r="8"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5m-11 0h.1"/></>,
  sound: <path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>,
  screen: <><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v3m-5 0h10"/></>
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
  {value:'save', label:'Дома', title:'Сохрани настройки дома',
   text:'Закрой игры и выбери нужные в библиотеке. Нажми «Сохранить в облако» и задай код или выбери «Сохранить архив» для ZIP'},
  {value:'load', label:'В клубе', title:'Загрузи на другом ПК',
   text:'Запусти игру один раз и закрой её. На вкладке «Загрузить» введи код или открой ZIP. Выбери игры и свой профиль, затем нажми «Применить настройки»'},
  {value:'restore', label:'После игры', title:'Верни всё как было',
   text:'Закрой игру. На вкладке «Загрузить» нажми «Вернуть прежние настройки». Проверь список игр и нажми «Восстановить»'}
]

function Preview({step}) {
  const [zoom, setZoom] = useState(false)
  function toggle(event) {
    const pane = event.currentTarget.parentElement
    const box = pane.getBoundingClientRect()
    const x = event.detail ? (event.clientX - box.left) / box.width : .5
    const y = event.detail ? (event.clientY - box.top) / box.height : .5
    setZoom(!zoom)
    if (!zoom) requestAnimationFrame(() => {
      pane.scrollLeft = x * pane.scrollWidth - pane.clientWidth / 2
      pane.scrollTop = y * pane.scrollHeight - pane.clientHeight / 2
    })
  }
  return <div className="large">
    <button onClick={toggle} aria-pressed={zoom} aria-label="Увеличить снимок">
      <img alt={step.title} width="2192" height="1460" src={'/assets/'+step.value+'-1.3.1.webp'}/>
    </button>
  </div>
}

function Showcase() {
  const [step, setStep] = useState('save')
  const [open, setOpen] = useState(false)
  const current = steps.find(item => item.value === step)
  const viewer = useRef(null)
  const move = delta => setStep(steps[(steps.indexOf(current) + delta + steps.length) % steps.length].value)
  const tabs = <GlassTabs aria-label="Этап переноса настроек" size="lg" className="steps"
      options={steps} value={step} onValueChange={setStep}/>
  const caption = <div className="caption" aria-live="polite" aria-atomic="true">
      <div key={step}><h3>{current.title}</h3><p>{current.text}</p></div>
    </div>
  return <>
    <button className="frame" onClick={()=>{setOpen(true); viewer.current.showModal()}} aria-haspopup="dialog" aria-label="Открыть обзор программы">
      {steps.map(item => <img key={item.value} width="2192" height="1460" src={'/assets/'+item.value+'-1.3.1.webp'}
        alt={item.title} aria-hidden={item !== current} className={item===current?'selected':''}/>)}
      <span className="zoom"><Icon name="zoom"/></span>
    </button>
    <div className="guide">{tabs}{caption}</div>
    <dialog ref={viewer} aria-label="Обзор SaveDrop" onClose={()=>setOpen(false)} onClick={e=>{if(e.target===viewer.current) viewer.current.close()}}
      onKeyDown={e=>{
        if(e.target.closest('[role="radiogroup"],.large [aria-pressed=true]'))return
        if(e.key==='ArrowRight')move(1)
        if(e.key==='ArrowLeft')move(-1)
      }}>
      <div className="viewer">
        <button className="dismiss" aria-label="Закрыть" onClick={()=>viewer.current.close()}><Icon name="close"/></button>
        {open && <Preview key={step} step={current}/>}
        {tabs}{caption}
      </div>
    </dialog>
  </>
}

createRoot(document.querySelector('#showcase')).render(<Showcase/>)
const gameRoot = document.getElementById('game-carousel')
const games = Array.from(gameRoot.querySelectorAll('figure'), figure => {
  const { src, alt: title } = figure.querySelector('img')
  return { src, title }
})
createRoot(gameRoot).render(<GameCarousel items={games}/>)

createRoot(document.querySelector('#tour')).render(
  <GlassButton size="xl" className="tour" icon={<Icon name="play"/>} iconPosition="start"
    onClick={()=>document.querySelector('.frame').click()}>Как это работает</GlassButton>
)

const features = [
  ['keys','Клавиатура и мышь','Перенеси назначения клавиш и кнопок мыши, включая боковые кнопки и колесо. Настройки геймпада не изменятся'],
  ['aim','Чувствительность и прицел','Сохрани привычную скорость мыши, чувствительность при приближении и внешний вид прицела'],
  ['sound','Звук и интерфейс','Перенеси громкость звуков и голосового чата, масштаб интерфейса и подсказки. Устройства ввода и вывода останутся местными'],
  ['screen','Графика и экран','По умолчанию разрешение, качество графики и поле зрения останутся как на этом ПК. Для переноса сними флажок «Оставить графику этого ПК»']
]

function Explore(){
  React.useLayoutEffect(alignInitialSection, [])
  const [active, select] = useState('keys')
  return <>
    <div className={'visual '+active} aria-hidden="true" data-glass-skip>
      <img className="key-photo" src="/assets/keyboard-lime.webp" loading="lazy" alt="" width="1536" height="1024"/>
      <div className="reticle"><i/><i/><i/><i/><i/></div>
      <div className="waves">{Array.from({length:51},(_,i)=>
        <i key={i} style={{height:(8+Math.sin((i+1)/53*Math.PI)*(33+26*Math.sin(i*.65)+24*Math.cos(i*1.72)))+'%',animationDelay:(-i*.16)+'s'}}/>
      )}</div>
      <div className="display"><img loading="lazy" src="/assets/sky.webp" alt=""/><span>2560 × 1440</span></div>
    </div>
    <GlassAccordion className="choices" variant="tiles" tempo="quick" bounce={false} collapsible={false}
      value={[active]} onValueChange={values=>{if(values.length)select(values[0])}}>
      {features.map(([id,title,copy])=>
        <GlassAccordionItem key={id} value={id}>
          <GlassAccordionTrigger className="choice"><span><Icon name={id}/>{title}</span></GlassAccordionTrigger>
          <GlassAccordionContent className="detail">{copy}</GlassAccordionContent>
        </GlassAccordionItem>
      )}
    </GlassAccordion>
  </>
}
createRoot(document.getElementById('explore')).render(<Explore/>)
