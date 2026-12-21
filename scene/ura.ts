import * as T from 'three'
import { block, group, part, rng, stone, TAU, tube } from './shapes.ts'

const wood = 0x693827, ochre = 0xb76837, ivory = 0xffedbf
const gold = 0xfeb33b, indigo = 0x245581, red = 0xb63b28, teal = 0x15736b

function surface(vertices: number[]) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  return geometry
}

function polar(angle: number, radius: number, height: number) {
  return [Math.sin(angle) * radius, height, Math.cos(angle) * radius]
}

// The early Zege church had a straw roof. In the later view the same
// cone is sheltered by red metal sheets with raised, folded seams.
export function uraRoof(metal: boolean): T.Group {
  const roof = new T.Group()
  const random = rng(1973)
  const sheets: number[][] = [[], [], [], []]
  const palette = metal
    ? [0xbc3e28, 0xc84b30, 0xb53626, 0xcf5034]
    : [0xd49346, 0xdfa655, 0xe7b45f, 0xcc8c44]
  if (metal) {
    const count = 48
    tube(roof, 0x722d25, 0, 2.09, 0, 2.79, 2.79, .14, count)
    for (let i = 0; i < count; i++) {
      const a = i * TAU / count, b = (i + 1) * TAU / count
      const l = polar(a, 2.8, 2.14), r = polar(b, 2.8, 2.14)
      const u = polar(a, .14, 4.55), v = polar(b, .14, 4.55)
      sheets[i % 4].push(...l, ...r, ...u, ...u, ...r, ...v)
      const rib = group(roof, 0, 0, 0, a)
      block(rib, 0x952f24, 0, 3.35, 1.47, .033, .048, 3.62)
        .rotation.x = Math.atan2(2.41, 2.66)
      if (i % 2 === 0) tube(rib, gold, 0, 1.98, 2.74, .024, .054, .106, 6)
    }
  } else {
    // Overlap the sheaves. Each has an uneven cut edge, a dark return
    // under the eave and a few finer stalks extending past its neighbours.
    for (let j = 0; j < 5; j++) {
      const count = 96 - j * 16
      const y = 2.1 + j * .49, radius = 2.76 - j * .523
      const top = Math.max(.095, radius - .61)
      for (let i = 0; i < count; i++) {
        const a = (i + j * .4) * TAU / count, b = a + TAU / count
        const lo = y + random() * .062, hi = y + .48
        const l = polar(a, radius, lo), r = polar(b, radius, lo)
        const u = polar(a, top, hi), v = polar(b, top, hi)
        const edge = polar((a + b) * .5, radius + .024, lo - .016 - random() * .082)
        const underL = polar(a, radius - .15, lo - .06)
        const underR = polar(b, radius - .15, lo - .06)
        const strip = sheets[Math.floor(random() * 4)]
        strip.push(...l, ...edge, ...u, ...edge, ...r, ...v, ...u, ...edge, ...v)
        sheets[3].push(...l, ...underL, ...edge, ...edge, ...underL, ...underR,
          ...edge, ...underR, ...r)
        sheets[i % 3].push(...l, ...polar(a * .78 + b * .22, radius + .03, lo - .1),
          ...polar(a, radius - .35, lo + .238))
      }
    }
  }
  sheets.forEach((vertices, i) => part(roof, surface(vertices), palette[i], 0, 0, 0))
  return roof
}

// A single woven bamboo screen, repeated around the open gallery.
// Each diagonal strip ducks behind the next at the fold.
function weave() {
  const bands: number[] = []
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 6; col++) {
      const x = -.375 + col * .125, y = row * .12
      const left = y + (col % 2) * .07, right = y + (1 - col % 2) * .07
      const a = [x, left, .016], b = [x + .125, right, .007]
      const c = [x, left + .056, .009], d = [x + .125, right + .056, .016]
      bands.push(...a, ...b, ...c, ...c, ...b, ...d)
    }
  }
  return surface(bands)
}

function finial(root: T.Group) {
  const crown = group(root, 0, 4.52, 0, .24)
  tube(crown, wood, 0, 0, 0, .146, .26, .19, 16)
  tube(crown, gold, 0, .115, 0, .093, .16, .115, 12)
  block(crown, gold, 0, .57, 0, .077, .94, .082)
  block(crown, gold, 0, .638, 0, .837, .077, .08)
  for (let i = 0; i < 4; i++) {
    const arm = group(crown, 0, .638, 0)
    arm.rotation.z = i * TAU / 4
    block(arm, gold, 0, .376, 0, .274, .068, .088)
    block(arm, gold, .122, .122, 0, .354, .041, .048).rotation.z = -TAU / 8
    for (const side of [-1, 1]) {
      stone(arm, ivory, .106 * side, .413, 0, .043, .057, .044)
    }
  }
  block(crown, red, 0, .638, 0, .117, .117, .096).rotation.z = TAU / 8
}

function paintedPanel(bay: T.Group, pigment: number, entrance: boolean) {
  block(bay, 0xe9ac54, 0, 1.17, 1.617, .617, 1.53, .048)
  block(bay, pigment, 0, 1.169, 1.643, .542, 1.439, .032)
  block(bay, ivory, 0, 1.227, 1.665, .059, .644, .032)
  block(bay, ivory, 0, 1.307, 1.662, .391, .058, .031)
  block(bay, gold, 0, 1.307, 1.689, .125, .125, .024).rotation.z = TAU / 8
  for (const side of [-1, 1]) {
    block(bay, ivory, side * .182, 1.307, 1.663, .051, .147, .029)
    block(bay, ivory, 0, 1.227 + side * .305, 1.665, .153, .048, .031)
    block(bay, gold, 0, 1.169 + side * .535, 1.661, .539, .023, .026)
    if (entrance) {
      stone(bay, gold, .064 * side, .813, 1.692, .034, .034, .037)
      for (const y of [.543, 1.794]) {
        block(bay, ivory, .156 * side, y, 1.668, .064, .064, .021).rotation.z = TAU / 8
      }
    }
  }
  if (entrance) {
    block(bay, wood, 0, 1.17, 1.66, .015, 1.439, .013)
    stone(bay, red, 0, 1.307, 1.702, .046, .046, .027)
  }
}

// Low wall with open approaches. Keep the path on the +Z axis clear.
function courtyard(root: T.Group) {
  const sides = 20
  for (let i = 0; i < sides; i++) {
    const bay = group(root, 0, 0, 0, i * TAU / sides)
    if (i % 5 !== 0) {
      block(bay, 0xb68562, 0, .15, 3.94, 1.27, .31, .19)
      block(bay, 0xe3b986, 0, .322, 3.94, 1.28, .064, .227)
    }
    block(bay, 0x916748, -.624, .214, 3.94, .24, .437, .247)
    block(bay, 0xf3d198, -.624, .455, 3.94, .28, .058, .29)
  }
  for (const side of [-1, 1]) {
    const jamb = group(root, .72 * side, 0, 3.94)
    block(jamb, 0xd19b6d, 0, .425, 0, .31, .85, .36)
    block(jamb, ivory, 0, .866, 0, .39, .096, .42)
    tube(jamb, ochre, 0, 1.016, 0, .07, .26, .21, 4).rotation.y = TAU / 8
    stone(jamb, gold, 0, 1.13, 0, .072, .085, .072)
  }
}

/** A stylised Ura Kidane Mehret on the Zege peninsula. Add uraRoof at
 * the same origin so time changes preserve the masonry, screens and cross. */
export function ura(): T.Group {
  const root = new T.Group()
  const n = 16, half = Math.PI / n
  const mat = weave()
  tube(root, 0x865b40, 0, .075, 0, 2.55, 2.61, .15, 32)
  tube(root, 0xc39166, 0, .216, 0, 2.452, 2.483, .132, 32)
  tube(root, 0xe9bf8c, 0, .338, 0, 2.393, 2.408, .113, 32)
  tube(root, wood, 0, 1.24, 0, 1.65, 1.65, 1.71, n).rotation.y = half
  tube(root, wood, 0, 2.055, 0, 2.65, 2.37, .177, 32)
  tube(root, 0x81502d, 0, 3.282, 0, .145, 2.624, 2.4, 32)
  for (let i = 0; i < n; i++) {
    const bay = group(root, 0, 0, 0, i * TAU / n)
    const entrance = i % 4 === 0
    const post = group(bay, 0, 0, 0, half)
    tube(post, wood, 0, 1.18, 2.23, .069, .088, 1.62, 8)
    block(post, ochre, 0, .529, 2.23, .183, .272, .183)
    block(post, gold, 0, 1.8, 2.23, .159, .072, .159)
    block(post, red, 0, 1.904, 2.23, .22, .139, .22)

    // Saturated paint and gilded relief on the inner drum, seen between screens.
    paintedPanel(bay, [indigo, teal, red, teal][i % 4], entrance)
    if (entrance) {
      block(bay, red, 0, 1.858, 2.19, .868, .194, .126)
      for (const x of [-.277, 0, .277]) {
        block(bay, gold, x, 1.86, 2.263, .099, .099, .039).rotation.z = TAU / 8
      }
      for (let j = 0; j < 3; j++) {
        const height = .13 * (j + 1)
        block(bay, j % 2 ? 0xdba875 : 0xf4d29d, 0, height / 2,
          2.95 - j * .246, 1.037 - .054 * j, height, .287)
      }
    } else {
      const tall = i % 2 === 0
      const h = tall ? 1.463 : .533
      block(bay, 0xb76e39, 0, .394 + h / 2, 2.185, .769, h, .063)
      const screen = part(bay, mat, 0xf1c27c, 0, .412, 2.216)
      screen.scale.y = (h - .05) / 1.33
      block(bay, wood, 0, .401 + h, 2.19, .85, .084, .127)
    }
  }
  courtyard(root)
  finial(root)
  return root
}
