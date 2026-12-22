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
