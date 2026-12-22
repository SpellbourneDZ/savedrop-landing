import {
  DoubleSide, FrontSide, Group, MathUtils, OrthographicCamera, Scene,
  ShaderMaterial, Vector3, WebGLRenderer
} from 'three'
import fragmentShader from './hardware.frag?raw'
import { createModels, loadMouse } from './models.js'

const vertexShader = `
  varying vec3 vNormalView;
  varying vec3 vNormalLocal;
  varying vec3 vView;
  varying vec3 vLocal;
  void main() {
    vLocal = position;
    vNormalLocal = normal;
    vNormalView = normalMatrix * normal;
    vView = vec3(0.,0.,1.) * mat3(modelViewMatrix);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`

const poses = {
  // Наклон, разворот, крен, размер в долях места на странице, глубина, фаза парения.
  w:     [-.54, .26, .36,.67,1,0],
  mouse: [-.09, .27,-.70,.42,1.3,2.4],
  aim:   [-.56,-.33,-.28,.72,.7,3.8],
  shift: [-.56, .39, .36,.72,.85,1.3]
}

export function startHardware() {
  const root = document.documentElement
  const orbit = document.querySelector('.orbit')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const pointer = matchMedia('(hover: hover) and (pointer: fine)')
  const canvas = document.createElement('canvas')
  canvas.className = 'hardware'
  const context = canvas.getContext('webgl2',{alpha:true,antialias:true})
  const fallback = () => root.classList.remove('dynamic-models','dynamic-mouse')
  if (!context) return fallback()
  const renderer = new WebGLRenderer({canvas,context,alpha:true,antialias:true})
  const scene = new Scene()
  const camera = new OrthographicCamera(-1,1,1,-1,1,3000)
  camera.position.z = 1500
  const keyLight = {value:new Vector3()}
  const night = {value:0}
  const materials = {}
  const finishes = ['porcelain','glass','ink','etch','edge','rubber','wheel','trim','shell','base','diffuser']
  finishes.forEach((name,finish)=>{
    const glass = name==='glass'
    materials[name] = new ShaderMaterial({
      vertexShader, fragmentShader, transparent:glass, depthWrite:!glass,
      side:glass ? DoubleSide : FrontSide,
      uniforms:{keyLight,night,finish:{value:finish}}
    })
  })
  const objects = createModels(materials)
  const items = Object.entries(poses).map(([name,[tilt,turn,roll,size,depth,phase]])=>{
    const model = objects[name]
    const pivot = new Group()
    pivot.add(model)
    scene.add(pivot)
    return {element:orbit.querySelector('.'+name),model,pivot,tilt,turn,roll,size,depth,phase}
  })

  let visible=false, stopped=false, frame=0, previous=0, clock=0
  let targetX=0,targetY=0,x=0,y=0,scroll=0
  let left=0,top=0,width=0,height=0
  const clamp = MathUtils.clamp
  function fail() {
    stopped = true
    cancelAnimationFrame(frame)
    canvas.remove()
    fallback()
  }
  canvas.addEventListener('webglcontextlost',fail)
  renderer.debug.onShaderError = (gl,program,vertex,fragment)=>{
    console.error(gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment))
    fail()
  }

  function draw(dt) {
    if (!visible || stopped || document.hidden || !width) return
    const still = reduced.matches
    const dark = root.classList.contains('dark')
    night.value = Number(dark)
    if (!still) clock += dt
    x = still ? 0 : MathUtils.damp(x,targetX,6,dt)
    y = still ? 0 : MathUtils.damp(y,targetY,6,dt)
    scroll = still ? 0 : MathUtils.damp(scroll,clamp(scrollY-top,0,680),9,dt)
    keyLight.value.set((dark ? .48 : -.42)+x*.46,.74-y*.43,dark ? .40 : .75).normalize()

    for (const item of items) {
      const {pivot,model,tilt,turn,roll,depth,phase,span,cx,cy,size} = item
      const t = clock*.68+phase
      const wave = still ? 0 : Math.sin(t)
      const sway = still ? 0 : Math.cos(t*.8)
      const travel = Math.min(1,width/980)*depth
      pivot.position.set(cx+travel*(x*13+2*sway),cy+travel*(y*9+scroll*.14)+span*.035*wave,0)
      pivot.rotation.set(-y*.20*depth,x*.23*depth,0,'YXZ')
      model.rotation.set(tilt+.046*sway,turn+.054*wave,roll+.051*wave+scroll*.00038*Math.sign(roll),'ZXY')
      model.scale.setScalar(size*span)
    }
    renderer.render(scene,camera)
    if (!stopped && !canvas.isConnected) orbit.append(canvas)
  }

  function tick(now) {
    if (!visible || stopped || document.hidden || reduced.matches) return
    const elapsed = now-previous
    const following = Math.abs(x-targetX)+Math.abs(y-targetY)>.004 || Math.abs(scroll-scrollY)>1
    if (elapsed >= (following ? 15 : 32)) {
      previous=now
      draw(Math.min(elapsed/1000,.08))
    }
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    previous = performance.now()
    draw(0)
    if (visible && !document.hidden && !stopped && !reduced.matches) frame=requestAnimationFrame(tick)
  }
  function layout() {
    const rect = orbit.getBoundingClientRect()
    width = rect.width
    height = rect.height
    left = rect.left
    top = rect.top+scrollY
    if (!width || !height || stopped) return
    const dpr = Math.min(devicePixelRatio,1.65,Math.sqrt(1350000/(width*height)))
    renderer.setSize(Math.round(width*dpr),Math.round(height*dpr),false)
    Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2})
    camera.updateProjectionMatrix()
    for (const item of items) {
      const spot = item.element.getBoundingClientRect()
      item.span = spot.width
      item.cx = spot.left-rect.left+spot.width/2-width/2
      item.cy = height/2-(spot.top-rect.top)-spot.height/2
    }
    sync()
  }
  const resize = new ResizeObserver(layout)
  loadMouse(materials).then(mouse => {
    if (stopped) return
    objects.mouse.add(mouse)
    root.classList.add('dynamic-mouse')
    sync()
  }).catch(error => console.warn('Не удалось загрузить модель мыши', error))
  resize.observe(orbit)
  for(const item of items) resize.observe(item.element)
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    sync()
  }).observe(orbit)
  new MutationObserver(()=>draw(0)).observe(root,{attributes:true,attributeFilter:['class']})
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',sync)
  function reset() { targetX=targetY=0 }
  window.addEventListener('blur',reset)
  document.documentElement.addEventListener('pointerleave',reset)
  window.addEventListener('pointermove',event=>{
    if (!visible || reduced.matches || event.pointerType==='touch' || !pointer.matches) return
    targetX = clamp((event.clientX-left)/width*2-1,-1,1)
    targetY = clamp(1-(event.clientY+scrollY-top)/height*2,-1,1)
  },{passive:true})
}
