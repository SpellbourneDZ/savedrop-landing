const bar = document.getElementById('bar')
const menu = document.getElementById('menu')
const intro = document.querySelector('.intro')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const pointer = matchMedia('(hover: hover) and (pointer: fine)')
const pieces = [...document.querySelectorAll('.piece')]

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

// A short pointer follow and different scroll speeds put the four objects at different depths.
const depths = [1, 1.3, .7, .85]
let x = 0, y = 0, frame = 0
function paint() {
  frame = 0
  bar.classList.toggle('scrolled', scrollY > 50)
  if (scrollY > intro.offsetHeight + 100) return
  const distance = Math.min(scrollY, 680)
  pieces.forEach((piece,i) => {
    const d = depths[i]
    piece.style.transform = reduce.matches ? '' :
      'translate3d(' + (x*d) + 'px,' + (y*d - distance*d*.14) + 'px,0) rotate(' + (distance*.023*(i%2 ? 1 : -1)) + 'deg)'
  })
}
function draw(){ if(!frame) frame = requestAnimationFrame(paint) }
intro.addEventListener('pointermove', event=>{
  if (!pointer.matches || reduce.matches) return
  x = (event.clientX / innerWidth - .5) * 28
  y = (event.clientY / innerHeight - .5) * 22
  draw()
})
intro.addEventListener('pointerleave', ()=>{ x = y = 0; draw() })
window.addEventListener('scroll', draw, {passive:true})
reduce.addEventListener('change',draw)
paint()

