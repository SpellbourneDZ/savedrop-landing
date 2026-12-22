import {
  WebGLRenderer, Mesh, Scene, OrthographicCamera, PlaneGeometry, ShaderMaterial,
  Color, Data3DTexture, LinearFilter, RepeatWrapping, RGFormat, Vector3
} from 'three'
import clouds from './clouds.frag?raw'
import gradflow from './horizon.frag?raw'

// Периодическое поле первого экрана. Первый канал задаёт клубы пара
// (расстояние до ближайшего центра), второй — более крупные неоднородности.
function makeField() {
  const size = 64
  const voxels = new Uint8Array(size ** 3 * 2)
  let seed = 539
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  const points = Float32Array.from({ length: 8 ** 3 * 4 }, random)
  const cell = (x,y,z) => 4 * ((x & 7) + 8*(y & 7) + 64*(z & 7))
  const fade = a => a*a*(3-2*a)
  let index = 0
  for (let k=0;k<size;k++) for (let j=0;j<size;j++) for (let i=0;i<size;i++) {
    const x=i/8, y=j/8, z=k/8
    let dist = 2, value = 0
    for (let c=(k>>3)-1;c<=(k>>3)+1;c++)
      for (let b=(j>>3)-1;b<=(j>>3)+1;b++)
        for (let a=(i>>3)-1;a<=(i>>3)+1;a++) {
          const n = cell(a,b,c)
          const u = x-a-points[n], v = y-b-points[n+1], w = z-c-points[n+2]
          dist = Math.min(dist,u*u+v*v+w*w)
          if (a>x-1 && b>y-1 && c>z-1)
            value += points[n+3]*fade(1-Math.abs(x-a))*fade(1-Math.abs(y-b))*fade(1-Math.abs(z-c))
        }
    voxels[index++] = 255 * Math.max(0,1-Math.sqrt(dist)*.85)
    voxels[index++] = 255 * Math.min(value,1)
  }
  const tex = new Data3DTexture(voxels,size,size,size)
  tex.format = RGFormat
  tex.wrapS = tex.wrapT = tex.wrapR = RepeatWrapping
  tex.magFilter = tex.minFilter = LinearFilter
  tex.needsUpdate = true
  return tex
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const root = document.documentElement
const camera = new OrthographicCamera(-1,1,1,-1,0,2)
const geometry = new PlaneGeometry(2,2)

function mount(container) {
  const footer = container.querySelector('footer')
  const canvas = document.createElement('canvas')
  canvas.className = 'atmosphere'
  canvas.setAttribute('aria-hidden','true')
  // Liquid Glass читает последний кадр между обновлениями фона.
  const context = canvas.getContext('webgl2', {alpha:!footer, antialias:false, depth:false, preserveDrawingBuffer:true})
  if (!context) {
    container.classList.add('static-sky')
    return
  }
  const renderer = new WebGLRenderer({canvas,context})
  const scene = new Scene()
  const pointer = new Vector3(.5,.2,0)
  const color = key => new Color(getComputedStyle(root).getPropertyValue(key).trim()).convertLinearToSRGB()
  const uniforms = {
    time:{value:0}, aspect:{value:1},
    ...(footer ? {
      base:{value:color('--page')}, accent:{value:color('--accent')},
      footerHeight:{value:0}, pointer:{value:pointer.clone()}
    } : { field:{value:makeField()}, night:{value:0} })
  }
  const material = new ShaderMaterial({
    uniforms, fragmentShader:footer ? gradflow : clouds, depthTest:false, depthWrite:false,
    vertexShader:`varying vec2 screenUV;
      void main(){screenUV=uv; gl_Position=vec4(position.xy,0.,1.);}`
  })
  const mesh = new Mesh(geometry,material)
  mesh.frustumCulled = false
  scene.add(mesh)
  let visible = false, frame = 0, last = 0, failed = false
  const interval = footer ? 1000/60-1 : 1000/24
  let pixels = 630000, slowFrames = 0
  function fail() {
    failed = true
    cancelAnimationFrame(frame)
    canvas.remove()
    container.classList.remove('has-clouds')
    container.classList.add('static-sky')
  }
  renderer.debug.onShaderError = (gl,program,vertex,fragment) => {
    console.error(gl.getShaderInfoLog(fragment))
    fail()
  }
  canvas.addEventListener('webglcontextlost',fail)
  function draw() {
    if (!visible || failed || document.hidden) return
    renderer.render(scene,camera)
    if (!failed && !canvas.isConnected) {
      container.append(canvas)
      if (!footer) container.classList.add('has-clouds')
    }
  }
  function tick(now) {
    if (!visible || failed || document.hidden || reduced.matches) return
    const elapsed = now-last
    if (elapsed >= interval) {
      // Снижаем только разрешение фона при устойчивой нагрузке на GPU.
      slowFrames = elapsed > 70 ? slowFrames + 1 : Math.max(0,slowFrames-1)
      if (slowFrames >= 10 && pixels > 170000) {
        pixels = Math.max(170000, Math.min(pixels,canvas.width*canvas.height)*.62)
        slowFrames = 0
        resize()
        return
      }
      const dt = Math.min(.12,elapsed/1000)
      uniforms.time.value += dt
      if (footer) uniforms.pointer.value.lerp(pointer,1-Math.exp(-6*dt))
      last = now
      draw()
    }
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    last = performance.now()
    if (footer && reduced.matches) uniforms.pointer.value.z = 0
    draw()
    if (visible && !document.hidden && !reduced.matches && !failed) frame = requestAnimationFrame(tick)
  }
  function resize() {
    const {clientWidth:w,clientHeight:h} = container
    if (!w || !h) return
    const scale = Math.min(1.25,Math.sqrt(pixels/(w*h)))
    uniforms.aspect.value = w/h
    if (footer) uniforms.footerHeight.value = footer.offsetHeight/h
    renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
    sync()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  if (footer) {
    observer.observe(footer)
    container.addEventListener('pointermove',event=>{
      if (reduced.matches || event.pointerType === 'touch') return
      const box = container.getBoundingClientRect()
      pointer.set((event.clientX-box.left)/box.width,1-(event.clientY-box.top)/box.height,1)
    },{passive:true})
    container.addEventListener('pointerleave',()=>{ pointer.z = 0 })
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(container)
  function theme() {
    if (footer) uniforms.base.value = color('--page')
    else uniforms.night.value = root.classList.contains('dark') ? 1 : 0
    draw()
  }
  theme()
  new MutationObserver(theme).observe(root,{attributes:true,attributeFilter:['class']})
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',sync)
}
document.querySelectorAll('.sky,.closing').forEach(mount)
