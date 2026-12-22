const bar = document.getElementById('bar')
const menu = document.getElementById('menu')
function menuOpen(open) {
  menu.setAttribute('aria-expanded', String(open))
  bar.classList.toggle('expanded', open)
}

menu.addEventListener('click', () => menuOpen(!bar.classList.contains('expanded')))
document.addEventListener('click', event => {
  if (!menu.contains(event.target) && bar.classList.contains('expanded')) menuOpen(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && bar.classList.contains('expanded')) {
    menuOpen(false)
    menu.focus()
  }
})

function openPolicy() {
  const section = document.getElementById(location.hash.slice(1))
  if (section instanceof HTMLDetailsElement) {
    section.open = true
  }
}
window.addEventListener('hashchange', openPolicy)
document.querySelectorAll('a[href="#privacy"],a[href="#signing"]').forEach(link => {
  link.addEventListener('click', () => { document.getElementById(link.hash.slice(1)).open = true })
})
openPolicy()

// Вкладки и иллюстрации над FAQ меняют высоту страницы при первом рендере.
export function alignInitialSection() {
  const hash = location.hash
  const section = document.getElementById(hash.slice(1))
  if (!section || hash === '#top') return
  document.fonts.ready.then(() => requestAnimationFrame(() => {
    if (location.hash === hash) section.scrollIntoView({behavior:'instant'})
  }))
}

const enter = new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) {
    entry.target.classList.add('visible')
    enter.unobserve(entry.target)
  }
}, {rootMargin:'0px 0px -5%'})
document.querySelectorAll('.enter').forEach(section => {
  section.classList.add('observed')
  enter.observe(section)
})

function updateBar() {
  bar.classList.toggle('scrolled', scrollY > 50)
}
window.addEventListener('scroll',updateBar,{passive:true})
updateBar()

const sky = document.querySelector('.night-sky')
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
let pointerX = 0, pointerY = 0, pending = false

function moveStars() {
  if (pending || !motion.matches || !document.documentElement.classList.contains('dark')) return
  pending = true
  requestAnimationFrame(() => {
    pending = false
    const range = Math.max(1,document.documentElement.scrollHeight-innerHeight)
    const progress = Math.max(0,Math.min(1,scrollY/range))
    sky.style.setProperty('--sky-x',pointerX+'px')
    sky.style.setProperty('--sky-y',(pointerY+80-160*progress)+'px')
  })
}

function centerStars() {
  pointerX = pointerY = 0
  moveStars()
}
window.addEventListener('pointermove',event => {
  if (event.pointerType !== 'mouse') return
  pointerX = (.5-event.clientX/innerWidth)*24
  pointerY = (.5-event.clientY/innerHeight)*18
  moveStars()
},{passive:true})
document.documentElement.addEventListener('pointerleave',centerStars)
window.addEventListener('blur',centerStars)
window.addEventListener('scroll',moveStars,{passive:true})
motion.addEventListener('change',moveStars)
new ResizeObserver(moveStars).observe(document.body)
new MutationObserver(moveStars).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
moveStars()
