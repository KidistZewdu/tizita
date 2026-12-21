import * as THREE from 'three'

/** A fictional lakeside church. Its first bay faces 15° east of local +Z. */
export function church(): THREE.Group {
  const root = new THREE.Group()
  root.name = 'Lakeside church'
  const n = 12
  const turn = 2 * Math.PI / n
  const half = turn / 2
  const { sin, cos } = Math
  const ivory = 0xffedbd, ochre = 0xcf8e57, sand = 0xe9b87d
  const wood = 0x813c2a, red = 0xba4e34, gold = 0xffbc46
  const recess = 0x1e4145, dark = 0x235450
  const green = [0x46867a, 0x599787, 0x3f7f77, 0x549380]
  const paints = new Map<number, THREE.MeshLambertMaterial>()
  const unitBox = new THREE.BoxGeometry()

  function piece(geometry: THREE.BufferGeometry, paint: number, y = 0, radius = 0, angle = 0) {
    let material = paints.get(paint)
    if (!material) {
      material = new THREE.MeshLambertMaterial({ color: paint, flatShading: true })
      paints.set(paint, material)
    }
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(radius * sin(angle), y, radius * cos(angle))
    mesh.rotation.y = angle
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
    return mesh
  }
  function box(color: number, w: number, h: number, d: number, y: number, r: number, a: number) {
    const mesh = piece(unitBox, color, y, r, a)
    mesh.scale.set(w, h, d)
    return mesh
  }
  function tier(color: number, y0: number, y1: number, bottom: number, top = bottom) {
    piece(new THREE.CylinderGeometry(top, bottom, y1 - y0, n), color, (y0 + y1) / 2)
  }

  // Steps and a stone platform with an inset wooden walkway.
  tier(0xa96b45, 0, .16, 2.46, 2.41)
  tier(ochre, .16, .31, 2.38)
  tier(sand, .31, .4, 2.33)
  tier(0x9b6247, .4, .415, 2.13)
  for (let i = 0; i < 4; i++) {
    box(i % 2 ? sand : 0xf2cd98, 1.05 - i * .05, .1 * (i + 1), .29,
      .05 * (i + 1), 2.98 - i * .21, half)
  }
  tier(recess, .41, 1.95, 1.66)

  // Cut the underside of the masonry into a true arch. The same piece
  // spans every pair of columns so oblique views see through the arcade.
  const columnRadius = 2.094
  const bayWidth = 2 * columnRadius * sin(half)
  const arch = new THREE.Shape()
  arch.moveTo(-bayWidth / 2, 1.24)
  arch.lineTo(-.441, 1.24)
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * i / 8
    arch.lineTo(-.44 * cos(a), 1.24 + .44 * sin(a))
  }
  arch.lineTo(bayWidth / 2, 1.24)
  arch.lineTo(bayWidth / 2, 1.85)
  arch.lineTo(-bayWidth / 2, 1.85)
  arch.closePath()
  const span = new THREE.ExtrudeGeometry(arch, { depth: .19, bevelEnabled: false })
  for (let i = 0; i < n; i++) {
    const a = i * turn, facing = a + half
    const doorway = i % 4 === 0
    const w = doorway ? .59 : .35
    const y = doorway ? .95 : 1.08
    box(0x94513b, w + .13, doorway ? 1.1 : .7, .08, y, 1.632, facing)
    box(doorway ? red : 0x112e37, w, doorway ? 1.05 : .6, .08, y, 1.651, facing)
    box(sand, .046, doorway ? 1.01 : .57, .04, y, 1.703, facing)
    box(gold, w * .8, .042, .04, 1.16, 1.712, facing)
    box(ochre, .29, .2, .29, .51, columnRadius, a)
    box(ivory, .193, .65, .193, .91, columnRadius, a)
    box(sand, .275, .105, .275, 1.221, columnRadius, a)
    piece(span, ivory, 0, columnRadius * cos(half) - .09, facing)
    box(red, .11, .15, .056, 1.761, columnRadius * cos(half) + .1, facing)

    // The interrupted low wall keeps the stair approach open.
    if (i !== 0) {
      box(sand, 1.56, .19, .114, .095, 2.92, facing)
      box(0xd18b5e, 1.56, .05, .15, .212, 2.92, facing)
    }
    box(0xeec48b, .21, .33, .21, .165, 3.02, a)
    box(ochre, .25, .066, .25, .355, 3.02, a)
  }
  tier(wood, 1.84, 1.945, 2.27, 2.46)
  tier(red, 1.945, 2.025, 2.49)
  tier(gold, 2.025, 2.078, 2.5)

  // Folded metal panels alternate in color. Seams follow the actual slope,
  // so the pattern stays registered if the view or sun direction changes.
  function roof(bottom: number, top: number, lo: number, hi: number, rib: number) {
    const x0 = bottom * sin(half), x1 = top * sin(half)
    const z0 = bottom * cos(half), z1 = top * cos(half)
    const face = new THREE.BufferGeometry()
    face.setAttribute('position', new THREE.Float32BufferAttribute([
      -x0, lo, z0, x0, lo, z0, x1, hi, z1, -x1, hi, z1,
    ], 3))
    face.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
    face.setIndex([0, 1, 2, 0, 2, 3])
    face.computeVertexNormals()
    const length = Math.hypot(bottom - top, hi - lo)
    for (let i = 0; i < n; i++) {
      const a = i * turn
      piece(face, green[i % green.length], 0, 0, a + half)
      box(dark, rib, rib, length, (hi + lo) / 2, (bottom + top) / 2, a)
        .rotateX(Math.atan2(hi - lo, bottom - top))
    }
  }
  roof(2.5, 1.04, 2.078, 3.29, .052)
  tier(gold, 2.284, 2.335, 2.272, 2.21)
  tier(red, 2.335, 2.451, 2.21, 2.071)
  tier(gold, 2.451, 2.495, 2.071, 2.018)
  tier(wood, 3.234, 3.31, 1.123)
  tier(ivory, 3.31, 3.735, 1.01)
  for (let i = 0; i < n; i++) {
    box(recess, .167, .27, .055, 3.52, .978, i * turn + half)
  }
  tier(red, 3.735, 3.805, 1.1, 1.23)
  tier(gold, 3.805, 3.858, 1.23)
  roof(1.23, .195, 3.858, 4.479, .042)
  tier(gold, 4.455, 4.546, .27, .206)
  tier(ochre, 4.546, 4.65, .132, .089)

  // A flared, gold openwork cross, made from solid pieces for side views.
  const cross = 0xffb52e
  const front = half + .14
  box(cross, .104, .891, .11, 5.036, 0, front)
  box(cross, .82, .104, .11, 5.14, 0, front)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2
    const cap = box(cross, .262, .092, .112, 5.14 + cos(a) * .386, 0, front)
    cap.translateX(sin(a) * .386).rotateZ(a)
    const rail = box(gold, .358, .048, .073, 5.14 + cos(a + Math.PI / 4) * .175, 0, front)
    rail.translateX(sin(a + Math.PI / 4) * .175).rotateZ(-a - Math.PI / 4)
  }
  box(red, .128, .128, .135, 5.14, 0, front).rotateZ(Math.PI / 4)
  return root
}
