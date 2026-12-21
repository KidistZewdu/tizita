import * as THREE from 'three'
import { dressFigure } from './textiles.ts'

type Point = [number, number, number]
const up = new THREE.Vector3(0, 1, 0)
const cream = 0xfff1ce, indigo = 0x22485c, teak = 0x9f5932, dark = 0x553326
const orange = 0xe36332, gold = 0xf1b845, jade = 0x168078, skin = 0x84452e

// All coordinates use Y up. Boats have a waterline at Y=0 and a bow at +X.
function model(name: string) {
  const group = new THREE.Group()
  group.name = name
  const paints = new Map<number, THREE.MeshLambertMaterial>()
  function add(geometry: THREE.BufferGeometry, color: number, at: Point) {
    if (!paints.has(color)) paints.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true }))
    const mesh = new THREE.Mesh(geometry, paints.get(color)!)
    mesh.position.set(...at)
    group.add(mesh)
    return mesh
  }
  const block = (color: number, at: Point, size: Point) =>
    add(new THREE.BoxGeometry(...size), color, at)
  function round(color: number, at: Point, size: Point) {
    const mesh = add(new THREE.IcosahedronGeometry(1, 0), color, at)
    mesh.scale.set(...size)
    return mesh
  }
  function rod(color: number, a: Point, b: Point, start: number, end = start, sides = 7) {
    const direction = new THREE.Vector3(...b).sub(new THREE.Vector3(...a))
    const tube = new THREE.CylinderGeometry(end, start, direction.length(), sides)
    const mesh = add(tube, color, [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2])
    mesh.quaternion.setFromUnitVectors(up, direction.normalize())
    return mesh
  }
  // Explicit back faces keep thin fabrics visible after merging all materials.
  function face(color: number, corners: Point[], cloth = false) {
    const points: number[] = []
    for (let i = 2; i < corners.length; i++) {
      points.push(...corners[0], ...corners[i-1], ...corners[i])
      if (cloth) points.push(...corners[i], ...corners[i-1], ...corners[0])
    }
    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    geom.computeVertexNormals()
    add(geom, color, [0, 0, 0])
  }
  return { group, add, block, round, rod, face }
}

type Parts = ReturnType<typeof model>

export function tankwa(): THREE.Group {
  const { group, rod, round } = model('Papyrus tankwa')
  // Lashed reed bundles, lifted and pinched at each end of the raft.
  const stations = [-1.19, -.92, -.52, 0, .59, .94, 1.19]
  const lift = [.31, .093, 0, 0, .01, .11, .39]
  const taper = [.21, .67, .98, 1, .92, .59, .19]
  for (const side of [-2, -1, 0, 1, 2]) {
    const edge = Math.abs(side) === 2
    const point = (i: number): Point => [
      stations[i], lift[i] + (edge ? .13 : .035), side * .128 * taper[i],
    ]
    const size = (i: number) => (edge ? .105 : .09) * (.55 + .45 * taper[i])
    for (let i = 1; i < stations.length; i++) {
      rod(edge ? 0xe4b152 : 0xc28636, point(i-1), point(i), size(i-1), size(i))
      if (edge && (i === 1 || i === 2 || i === 5 || i === 6)) {
        const [x,y,z] = point(i)
        rod(0x975a24, [x-.015,y,z], [x+.015,y,z], size(i)+.01)
      }
    }
  }
  for (const z of [-.115, .115]) rod(0x91a145, [-.8,.245,z], [-.17,.25,z], .13)
  rod(0xd1d068, [-.85,.42,0], [-.18,.39,0], .135, .15)
  for (const x of [-.69, -.31]) rod(teak, [x,.27,-.23], [x,.57,0], .018)
  for (const x of [-.69, -.31]) rod(teak, [x,.27,.23], [x,.57,0], .018)
  // Seated paddler and a wooden blade meeting the water.
  round(indigo, [.41,.23,0], [.24,.105,.14])
  rod(cream, [.28,.21,0], [.31,.5,.015], .1, .14)
  round(skin, [.33,.6,.03], [.107,.133,.102])
  rod(gold, [.32,.667,.025], [.32,.7,.025], .17, .15, 10)
  rod(0xc89042, [.32,.7,.025], [.32,.778,.025], .104, .066)
  rod(teak, [.646,.681,.205], [.1,-.04,.69], .021)
  rod(0xaf612f, [.267,.18,.54], [.095,-.045,.693], .036,.07,5)
  rod(skin, [.31,.47,.119], [.425,.389,.402], .043)
  rod(skin, [.33,.48,-.08], [.587,.605,.25], .04)
  return group
}

// The deck, sheer, stripe and keel follow one flared cross-section profile.
function hull(p: Parts, length: number, beam: number, height: number, paint: number[]) {
  const sections = [-1, -.73, -.22, .38, .76, 1]
  const widths = [.56, .9, 1, .91, .55, .026]
  const rise = [.08, .01, 0, .015, .17, .38]
  const levels = [-.2,.47,.65,.9,1]
  const flare = [.69,.87,.93,.99,1]
  function pt(i: number, layer: number, side: number): Point {
    return [sections[i] * length/2 * (.9 + .1*flare[layer]),
      height * (levels[layer] + rise[i] * Math.max(0,levels[layer])),
      side * beam/2 * widths[i] * flare[layer]]
  }
  for (let i = 1; i < sections.length; i++) {
    for (let j = 1; j < levels.length; j++) {
      for (const s of [-1,1]) {
        const quad = [pt(i-1,j-1,s), pt(i,j-1,s), pt(i,j,s), pt(i-1,j,s)]
        p.face(paint[j-1], s === 1 ? quad : quad.reverse())
      }
    }
    p.face(paint[4], [pt(i-1,4,-1), pt(i-1,4,1), pt(i,4,1), pt(i,4,-1)])
  }
  for (const i of [0, sections.length-1]) {
    for (let j = 1; j < levels.length; j++) {
      const end = [pt(i,j-1,-1), pt(i,j-1,1), pt(i,j,1), pt(i,j,-1)]
      p.face(paint[j-1], i === 0 ? end : end.reverse())
    }
  }
}

export function sailboat(): THREE.Group {
  const p = model('Sailing boat')
  const { group, rod, face, block } = p
  hull(p, 3.1, 1.03, .395, [0x81412a, cream, jade, dark, 0xd69a57])
  rod(dark, [.15,.38,0], [.15,3.83,0], .051, .023)
  rod(teak, [-1.37,.64,.03], [.18,.69,0], .035)
  rod(dark, [.15,3.6,0], [1.49,.54,0], .012, .012, 4)
  rod(dark, [.15,3.6,0], [-1.37,.41,0], .012, .012, 4)
  block(teak, [-.78,.485,0], [.46,.16,.61])

  // Broad mainsail and a smaller jib. The cloth has a curved foot and belly.
  function sail(dir: number, width: number, top: number, base: number) {
    function cloth(u: number, v: number): Point {
      const bulge = Math.sin(u*Math.PI) * (1-v)
      return [
        .15 + dir * (.051 + width * u * (1-v)),
        base + (top-base) * v - .074 * bulge,
        bulge * (.1 + .32 * Math.sin(v*Math.PI)) + .12 * dir * u * (1-v)
      ]
    }
    const levels = [0, .068, .105, .38, .68, 1]
    for (let i=0; i<5; i++) {
      const u=i/5, w=(i+1)/5
      for (let j=1; j<levels.length; j++) {
        const v=levels[j-1], t=levels[j]
        const patch = [cloth(u,v),cloth(w,v),cloth(w,t)]
        if (t < 1) patch.push(cloth(u,t))
        const tint = dir < 0 ? 0xfff6db : 0xffdfaa
        face(j === 2 ? (dir < 0 ? orange : jade) : tint, patch, true)
      }
    }
  }
  sail(-1, 1.46, 3.5, .78)
  sail(1, 1.2, 3.4, .72)
  face(orange, [[.16,3.82,0],[-.5,3.74,.056],[.16,3.58,0]], true)
  return group
}

export function ferry(): THREE.Group {
  const p = model('Passenger launch')
  const { group, block, rod, add, face } = p
  hull(p, 3.7, 1.36, .47, [0x15314d, 0x2e6787, cream, indigo, 0xc99154])
  block(0xf9edcc, [-.145,.79,0], [2.53,.66,1.045])
  block(indigo, [.6,1.16,0], [1.14,.14,1.18])
  for (const side of [-1,1]) {
    for (let j=0; j<6; j++) {
      block(0x214856, [-1.16+j*.4,.866,.531*side], [.325,.298,.035])
    }
    block(0xc44824, [-.146,.63,.533*side], [2.52,.044,.042])
    for (const x of [-1.03,-.22,.56]) {
      add(new THREE.TorusGeometry(.112,.033,4,10), 0x223235, [x,.347,.65*side])
    }
    add(new THREE.TorusGeometry(.138,.044,5,12), orange, [-.99,.753,.599*side])
    for (const x of [1.15,1.46,1.74]) {
      const z=(1.86-x)*.62*side
      rod(cream,[x,.52,z],[x,.798,z],.018)
    }
    rod(cream, [1.15,.798,.442*side], [1.74,.798,.074*side], .021)
  }
  for (const z of [-.222,.222]) block(indigo,[1.13,.87,z],[.043,.34,.403])
  block(0x284f79, [-.15,1.12,0], [2.79,.118,1.25])
  block(cream, [-.15,1.2,0], [2.8,.066,1.26])
  block(0x387494, [-.44,1.253,0], [1.86,.051,.88])
  rod(0xf3c873,[.67,1.23,0],[.67,1.9,0],.036,.02)
  for (const [layer,color] of [0x308759,0xffc235,orange].entries()) {
    const y=1.9-layer*.083
    face(color, [[.67,y,0],[.13,y-.06,.05],[.13,y-.143,.05],[.67,y-.083,0]], true)
  }
  return group
}

function vendor(p: Parts, x: number, z: number, cloth: number, headwrap: boolean) {
  if(headwrap||cloth===cream){
    const look=headwrap?(x<0?0:1):2
    const trader=dressFigure(p.group,look,.681,skin,look+1)
    trader.position.set(x,0,z)
    trader.rotation.y=x<0?.21:-.33
    return
  }
  const { rod, round } = p
  for (const dir of [-1,1]) {
    rod(indigo,[x+dir*.054,0,z],[x+dir*.05,.274,z],.041,.05)
    rod(skin,[x+dir*.116,.407,z],[x+dir*.138,.257,z+.075],.034)
  }
  rod(cloth,[x,.149,z],[x,.452,z],headwrap ? .142 : .095,.113)
  round(skin, [x,.535,z], [.106,.125,.106])
  round(headwrap ? cream : 0x362328,[x,.605,z-.012],[.117,.091,.113])
  if (headwrap) round(cream,[x,.646,z-.043],[.086,.079,.077])
}

function jar(p: Parts, x: number, z: number, h: number, color: number) {
  const at = (y: number): Point => [x,h*y,z]
  p.rod(color, at(0), at(.42), h*.193, h*.416, 8)
  p.rod(color, at(.42), at(.72), h*.416, h*.14, 8)
  p.rod(color, at(.72), at(.94), h*.14, h*.188, 8)
  p.rod(dark, at(.94), at(.97), h*.135, h*.135, 8)
}

export function market(): THREE.Group {
  const p = model('Lakeside market')
  const { group, block, rod, round, face } = p
  // Staggered stripes wrap continuously around both slopes and the hanging valance.
  for (const i of [0,1]) {
    const x = i ? 1.303 : -1.303
    const ridge = i ? 1.405 : 1.51
    const tone = i ? 0xe39b26 : 0xbc492e
    for (const dir of [-1,1]) {
      for (const z of [-.92,.28]) {
        rod(teak, [x+dir*1.072,0,z],[x+dir*1.072,ridge-.18,z],.042)
      }
      block(dark,[x+dir*1.072,ridge-.229,-.32],[.085,.085,1.441])
    }
    block(teak,[x,ridge-.284,.423],[2.45,.07,.08])
    for (let n=0; n<9; n++) {
      const l=x-1.215+n*.27, r=l+.27, color = n % 2 ? cream : tone
      const eave = ridge-.28
      face(color,[[l,eave,-1.125],[l,ridge,-.34],[r,ridge,-.34],[r,eave,-1.125]],true)
      face(color,[[l,ridge,-.34],[l,eave,.508],[r,eave,.508],[r,ridge,-.34]],true)
      face(color,[[l,eave,.508],[l,eave-.135,.508],[(r+l)/2,eave-.18,.508],
        [r,eave-.135,.508],[r,eave,.508]],true)
    }
    block(0x84462a,[x,.17,.113],[1.938,.34,.53])
    block(teak,[x,.334,.113],[2.09,.065,.592])
    block(i ? jade : 0xdf8e30,[x,.21,.386],[1.826,.281,.036])
    block(cream,[x,.132,.41],[1.828,.038,.018])
    for (let j=0; j<4; j++) {
      const px = x-.747 + j*.498
      const color = [0xc53e24,0xeb7d2e,0x92ad42,0xf9ca52,0x83a947][j+i]
      rod(0xcc8644, [px,.36,.138], [px,.455,.138], .158,.219,8)
      round(color, [px,.455,.138], [.224,.146,.227])
      round(color, [px+.044,.556,.15], [.085,.077,.089])
    }
    vendor(p,x-.23,-.304,i ? orange : jade,true)
    vendor(p,x+.347,.797,i ? 0x51729a : cream,false)
  }
  // Open grain sacks and hand-thrown pottery sit just outside the shade.
  for (const [i,x] of [-2.26,-1.84,-1.46].entries()) {
    const h = [.387,.49,.328][i], z = [.736,.819,.704][i]
    rod(0xd2a468,[x,0,z],[x,h,z],.174,.194,8)
    rod(cream,[x,h-.068,z],[x,h,z],.206,.214,8)
    round([0x9d5831,0xf6ba4c,0xd78826][i],[x,h,z],[.19,.103,.19])
  }
  jar(p, .434,.701,.6,0xa74e27)
  jar(p, .89,.834,.481,0xc26c39)
  jar(p, .612,1.066,.313,0x66382a)
  vendor(p,-.17,.83,0x914e40,true)
  vendor(p,2.262,.606,0xedac37,false)
  return group
}
