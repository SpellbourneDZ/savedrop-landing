import {
  BufferGeometry, Float32BufferAttribute, Group, Mesh, Path, RingGeometry,
  Shape, ShapeGeometry
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import mouseUrl from './assets/mouse.glb?url'

const { PI, sin, cos, max, min } = Math

// Computer mouse, zhe_kan (CC BY 4.0). Условия и изменения в /mouse-license.txt
export async function loadMouse(materials) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene } = await loader.loadAsync(mouseUrl)
  scene.traverse(part => {
    if (!part.isMesh) return
    const original = part.material
    part.material = materials[original.name] ?? materials.shell
    original.dispose()
  })
  return scene
}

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

export function createModels(materials) {
  const shell = keyShell()
  return {
    w: keycap(shell,materials.porcelain,materials.ink,'w'),
    mouse: new Group(),
    aim: keycap(shell,materials.glass,materials.etch,'aim'),
    shift: keycap(shell,materials.glass,materials.etch,'shift')
  }
}
