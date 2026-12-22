import {
  BufferGeometry, Float32BufferAttribute, Group, Mesh, Path, RingGeometry,
  Shape, ShapeGeometry
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const { PI, sin, cos, sqrt, abs, max, min, asin } = Math
const tau = PI * 2

// Общая сетка для поверхностей, построенных по поперечным сечениям.
function surface(columns, rows, point, closed = false) {
  const vertices = [], indices = []
  const stride = closed ? columns : columns + 1
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i < stride; i++) {
      vertices.push(...point(i / columns, j / rows, i, j))
      if (j === rows || i === columns) continue
      const a = j * stride + i
      const b = j * stride + (i + 1) % stride
      indices.push(a,b,a + stride, b,b + stride,a + stride)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function part(parent, geometry, material) {
  const mesh = new Mesh(geometry,material)
  parent.add(mesh)
  return mesh
}

// Ширина, радиус угла и высота каждого кольца клавиши, от основания до чаши.
const sections = [
  [0,0,-.26], [.455,.09,-.26], [.482,.10,-.256], [.497,.104,-.245],
  [.50,.106,-.226], [.498,.106,-.203], [.418,.096,.184], [.411,.094,.208],
  [.403,.094,.226], [.391,.093,.239], [.378,.092,.247], [.36,.09,.25],
  [.34,.088,.249], [.315,.083,.246], [.27,.078,.240], [.22,.068,.234],
  [.16,.052,.23], [.10,.033,.227], [.04,.013,.225], [0,0,.225]
]

function keyShell() {
  const arc = 10, flat = 10, side = arc + flat
  return surface(side*4,sections.length-1,(_,__,i,j)=>{
    const [w,r,z] = sections[j]
    const corner = Math.floor(i/side)
    const a = corner*PI/2
    const k = i%side
    const t = min(k/arc,1)*PI/2
    const x = w-r + r*cos(t) - max(k-arc,0)/flat*2*(w-r)
    const y = w-r + r*sin(t)
    return [x*cos(a)-y*sin(a), x*sin(a)+y*cos(a),z]
  },true)
}

function polygon(points, path = new Shape()) {
  points.forEach(([x,y],i) => i ? path.lineTo(x,y) : path.moveTo(x,y))
  path.closePath()
  return path
}

function keycap(shell, material, ink, symbol) {
  const group = new Group()
  part(group,shell,material)
  // Печатные знаки состоят из контуров на лицевой грани.
  if (symbol === 'w') {
    const w = polygon([[-.253,.175],[-.163,.175],[-.104,-.062],[-.04,.175],
      [.04,.175],[.104,-.062],[.163,.175],[.253,.175],[.145,-.175],
      [.062,-.175],[0,.043],[-.062,-.175],[-.145,-.175]])
    part(group,new ShapeGeometry(w),ink).position.z = .241
  } else if (symbol === 'shift') {
    const arrow = polygon([[0,.252],[.235,.006],[.112,.006],[.112,-.222],
      [-.112,-.222],[-.112,.006],[-.235,.006]])
    arrow.holes.push(polygon([[0,.184],[.13,.052],[.066,.052],[.066,-.176],
      [-.066,-.176],[-.066,.052],[-.13,.052]],new Path()))
    part(group,new ShapeGeometry(arrow),ink).position.z = .239
  } else {
    part(group,new RingGeometry(.166,.195,80),ink).position.z = .237
    const tick = new RoundedBoxGeometry(.03,.16,.004,2,.002)
    for (let i=0;i<4;i++) {
      const t = i*PI/2
      const mark = part(group,tick,ink)
      mark.rotation.z = t
      mark.position.set(-.178*sin(t),.178*cos(t),.24)
    }
  }
  return group
}

// Продольный профиль мыши: отрицательные значения t соответствуют задней части.
function profile(t) {
  const w = .612 * max(0,1 - abs(t)**(t>0 ? 3.35 : 2.45))**.45
    * (1-.107*Math.exp(-((t-.05)**2)/.115))
  const top = .38-.245*(t+.24)**2-.25*max(-t,0)**5+.07*max(t,0)**8
  const shoulder = top - (.23-.084*t)*min(1,w*2.7)
  const bottom = -.357 + .07*t**8
  return {w,top,shoulder,bottom}
}

function mouse(materials) {
  const {porcelain, seam, rubber, mint, grip} = materials
  const group = new Group()
  const length = 1.17
  const split = .034
  // Плавно сводим концы оболочки и оставляем вырез под ролик.
  function cover(u,t,side,inside) {
    const {w,top,shoulder} = profile(t)
    const slot = .007 + .104*sqrt(max(0,1-((t-.502)/.211)**8))
    const start = side ? asin(min(.99,slot/max(w,.0001))) : -PI/2
    const phi = start + (PI/2-start)*u
    const x = w*sin(phi)
    const lip = inside ? .018 : .009*max(0,1-min(abs(t-split)*length,side ? x-slot : 1)/.016)**2
    const z = shoulder+(top-shoulder)*cos(phi) - lip
    return [(side || 1)*x, t*length,z]
  }
  const across = u => .5-.5*cos(PI*u)
  function panel(t0,t1,side,inside=false) {
    const geo = surface(side ? 32 : 56,side ? 88 : 56,(u,v)=>{
      const t = t0+(t1-t0)*across(v)
      return cover(across(side<0 ? 1-u : u),t,side,inside)
    })
    part(group,geo,inside ? seam : porcelain)
  }
  panel(-1,1,0,true)
  panel(-1,split-.006,0)
  for(const side of [-1,1]) {
    panel(split+.006,1,side)
    // Панель хвата со слегка подогнутым нижним краем.
    const wall = surface(32,96,(u,v)=>{
      const t = -cos(PI*v)
      const {w,shoulder,bottom} = profile(t)
      const f = side>0 ? u : 1-u
      const a = f*PI/2
      const x = w*(.88+.12*cos(a)-.085*f**5)
      const z = shoulder-.009-(shoulder-bottom-.009)*sin(a)
      return [side*x,t*length,z]
    })
    part(group,wall,grip)
    const inset = surface(3,96,(u,v)=>{
      const t = -cos(PI*v)
      const {w,shoulder} = profile(t)
      return [side*w*.997,t*length,shoulder-(side>0 ? u : 1-u)*.036]
    })
    part(group,inset,seam)
  }
  const sole = surface(10,80,(u,v)=>{
    const t = -cos(v*PI)
    const {w,bottom} = profile(t)
    return [(1-2*u)*w*.795,t*length,bottom+.004]
  })
  part(group,sole,rubber)

  // Отдельные кнопки повторяют наклон боковины.
  for (const t of [-.125,.144]) {
    const {w,shoulder} = profile(t)
    const angle = Math.atan2(profile(t+.12).w-profile(t-.12).w,length*.24)
    for (const rim of [true,false]) {
      const geo = rim ? new RoundedBoxGeometry(.078,.316,.149,4,.038)
                      : new RoundedBoxGeometry(.091,.296,.126,4,.045)
      const key = part(group,geo,rim ? seam : porcelain)
      key.position.set(w+(rim ? -.026 : -.005),t*length,shoulder-.122)
      key.rotation.set(-.044,.086,-angle)
    }
  }

  // Рельеф протектора задаётся радиусом, он остаётся видимым при поворотах.
  const wheel = new Group()
  group.add(wheel)
  wheel.position.set(0,.502*length,.145)
  const tread = surface(48*6,14,(u,v)=>{
    const a = u*tau
    const r = .222-.005*(.5+.5*cos(a*48))-.018*abs(2*v-1)**6
    return [v*.164-.082,r*cos(a),r*sin(a)]
  },true)
  part(wheel,tread,mint)
  for(const side of [-1,1]) {
    const hub = surface(64,5,(u,v)=>{
      const a = u*tau
      const r = .204*(side>0 ? 1-v : v)
      return [side*.082,r*cos(a),r*sin(a)]
    },true)
    part(wheel,hub,mint)
  }
  return group
}

export function createModels(materials) {
  const shell = keyShell()
  return {
    w: keycap(shell,materials.porcelain,materials.ink,'w'),
    mouse: mouse(materials),
    aim: keycap(shell,materials.glass,materials.etch,'aim'),
    shift: keycap(shell,materials.glass,materials.etch,'shift')
  }
}
