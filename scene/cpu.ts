import * as THREE from 'three'

// A software path for the same flat meshes and camera used by the WebGL view.
// Integer pixel centers. Orthographic depth is linear, perspective depth
// stores -1 / distance along the view axis so nearer values still sort first.
const shadowSize = 1024
const gamma = Uint8Array.from({ length: 4097 }, (_, i) => {
  const x = i / 4096
  return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055))
})
function srgb(x: number) {
  return gamma[Math.min(4096, Math.max(0, Math.round(4096 * x)))]
}
function rgb(r: number, g: number, b: number) {
  return srgb(r) | (srgb(g) << 8) | (srgb(b) << 16)
}

type Surface = { w: number; h: number; depth: Float32Array; ids?: Uint32Array }

// Keep w until the near plane is clipped. Projecting a point behind the eye
// straight to pixels would flip its triangle across the entire screen.
function projectPoint(out:THREE.Vector3, p:THREE.Vector3, m:number[], s:Surface, near:number, far:number) {
  const x=m[0]*p.x+m[4]*p.y+m[8]*p.z+m[12]
  const y=m[1]*p.x+m[5]*p.y+m[9]*p.z+m[13]
  const w=m[3]*p.x+m[7]*p.y+m[11]*p.z+m[15]
  out.set(x,y,w)
  // A common outside bit rejects the entire face before lighting. The
  // scanline bounds crop partial intersections with the four screen edges.
  return (w<near?1:0)|(w>far?2:0)|(x<0?4:0)|(x>(s.w-1)*w?8:0)|
    (y<0?16:0)|(y>(s.h-1)*w?32:0)
}

function clipDepth(input:THREE.Vector3[], count:number, output:THREE.Vector3[], plane:number, side:number) {
  let size=0, a=input[count-1]
  for(let i=0;i<count;i++){
    const b=input[i], inside=(b.z-plane)*side>=0
    if(inside!==((a.z-plane)*side>=0)){
      const edge=output[size++].lerpVectors(a,b,(plane-a.z)/(b.z-a.z))
      edge.z=plane
    }
    if(inside)output[size++].copy(b)
    a=b
  }
  return size
}

function divide(p:THREE.Vector3) {
  const inv=1/p.z
  p.set(p.x*inv,p.y*inv,-inv)
}

function fogMix(col:number, fog:number, amount:number) {
  if(amount>=1)return fog
  const t=1-amount
  return Math.round((col&255)*t+(fog&255)*amount) |
    Math.round((col>>8&255)*t+(fog>>8&255)*amount)<<8 |
    Math.round((col>>16&255)*t+(fog>>16&255)*amount)<<16
}

// The scanline spans include both triangle edges to avoid cracks. We defer
// lighting/shadow lookup to the winner of the depth test at each pixel.
function triangle(s: Surface, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, id: number, near: number) {
  let tmp
  if (a.y > b.y) { tmp = b; b = a; a = tmp }
  if (b.y > c.y) { tmp = c; c = b; b = tmp }
  if (a.y > b.y) { tmp = b; b = a; a = tmp }
  const lo = Math.max(0, Math.ceil(a.y))
  const hi = Math.min(s.h - 1, Math.floor(c.y))
  if (hi < lo || Math.min(a.x, b.x, c.x) >= s.w || Math.max(a.x, b.x, c.x) < 0) return false
  const dx1 = b.x - a.x, dy1 = b.y - a.y, dx2 = c.x - a.x, dy2 = c.y - a.y
  const area = dx1 * dy2 - dx2 * dy1
  if (Math.abs(area) < 1e-8) return false
  const dzdx = ((b.z - a.z) * dy2 - (c.z - a.z) * dy1) / area
  const dzdy = ((c.z - a.z) * dx1 - (b.z - a.z) * dx2) / area
  const top = dy1 ? dx1 / dy1 : 0, left = dx2 / dy2
  const bottom = c.y === b.y ? 0 : (c.x - b.x) / (c.y - b.y)
  let written=false
  for (let y = lo; y <= hi; y++) {
    const xa = a.x + left * (y - a.y)
    const xb = y < b.y ? a.x + top * (y - a.y) : b.x + bottom * (y - b.y)
    const start = Math.max(0, Math.ceil(Math.min(xa, xb)))
    const end = Math.min(s.w - 1, Math.floor(Math.max(xa, xb)))
    let z = a.z + dzdx * (start - a.x) + dzdy * (y - a.y)
    let i = y * s.w + start
    for (let x = start; x <= end; x++, i++, z += dzdx) {
      if (z >= near && z < s.depth[i]) {
        s.depth[i] = z
        if (s.ids) s.ids[i] = id
        written=true
      }
    }
  }
  return written
}

export class SoftwareView {
  private ctx: CanvasRenderingContext2D
  private frame?: ImageData
  private screen?: Surface
  private shadows: Surface = { w: shadowSize, h: shadowSize, depth: new Float32Array(shadowSize ** 2) }
  private fixedDepth?: Float32Array
  private fixedKey=''
  private lit = new Uint32Array(0)
  private shaded = new Uint32Array(0)
  private bias = new Float32Array(0)
  private fogged = new Uint8Array(0)

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { alpha: true })
    if (!context) throw new Error('A 2D canvas is required to draw this view.')
    this.ctx = context
  }

  resize(width: number, height: number, ratio: number, pixelBudget=1_800_000) {
    const scale = Math.min(Math.max(2, ratio), Math.sqrt(pixelBudget / Math.max(1, width * height)))
    const w = Math.max(1, Math.floor(width * scale))
    const h = Math.max(1, Math.floor(height * scale))
    if (this.screen?.w === w && this.screen.h === h) return
    this.ctx.canvas.width = w
    this.ctx.canvas.height = h
    this.frame = this.ctx.createImageData(w, h)
    this.screen = { w, h, depth: new Float32Array(w * h), ids: new Uint32Array(w * h) }
  }

  render(scene: THREE.Scene, camera: THREE.OrthographicCamera | THREE.PerspectiveCamera,
      shadowSpan=camera instanceof THREE.PerspectiveCamera?76:48) {
    const unit = shadowSpan / shadowSize
    const s = this.screen
    if (!this.frame || !s?.ids) return
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    const sun = scene.children.find((o): o is THREE.DirectionalLight => o.visible && o instanceof THREE.DirectionalLight)
    const hemi = scene.children.find((o): o is THREE.HemisphereLight => o.visible && o instanceof THREE.HemisphereLight)
    const direction = sun ? sun.position.clone().sub(sun.target.position).normalize() : new THREE.Vector3(0, 1, 0)
    const sky = hemi ? hemi.color.clone().multiplyScalar(hemi.intensity / Math.PI) : new THREE.Color(1, 1, 1)
    const ground = hemi ? hemi.groundColor.clone().multiplyScalar(hemi.intensity / Math.PI) : sky.clone()
    const direct = sun ? sun.color.clone().multiplyScalar(sun.intensity / Math.PI) : new THREE.Color(0)
    const eye = camera.getWorldDirection(new THREE.Vector3()).negate()
    const perspective=camera instanceof THREE.PerspectiveCamera
    const project = new THREE.Matrix4().makeScale(s.w/2, -s.h/2, perspective?1:(camera.far-camera.near)/2)
      .setPosition((s.w-1)/2, (s.h-1)/2, perspective?0:(camera.near+camera.far)/2)
      .multiply(camera.projectionMatrix)
    if(perspective) {
      // Output homogeneous (screenX*w, screenY*w, -1, w). Its inverse
      // later takes the winning pixel and its interpolated depth into light space.
      project.elements[10]=0
      project.elements[14]=-1
    }
    project.multiply(camera.matrixWorldInverse)
    const light = new THREE.Matrix4().makeScale(1/unit, 1/unit, -1).setPosition(shadowSize/2, shadowSize/2, 0)
      .multiply(new THREE.Matrix4().lookAt(direction, new THREE.Vector3(), THREE.Object3D.DEFAULT_UP).invert())
    const meshList: THREE.Mesh[] = []
    let faces = 1
    scene.traverseVisible(o => {
      if (o instanceof THREE.Mesh && o.layers.test(camera.layers) && o.material.visible !== false) {
        meshList.push(o)
        faces += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
      }
    })
    if (faces > this.lit.length) {
      this.lit = new Uint32Array(faces)
      this.shaded = new Uint32Array(faces)
      this.bias = new Float32Array(faces)
      this.fogged = new Uint8Array(faces)
    }
    s.depth.fill(perspective?-1/camera.far:camera.far)
    s.ids.fill(0)
    const a = new THREE.Vector3(), b = a.clone(), c = a.clone(), n = a.clone()
    const pa = a.clone(), pb = b.clone(), pc = c.clone()
    const facePoints=[pa,pb,pc], atNear=Array.from({length:4},()=>a.clone()), atFar=Array.from({length:5},()=>a.clone())
    const localEye = a.clone(), towardEye = a.clone(), edge = a.clone()
    // Panning the camera leaves the town's shadow unchanged. Reuse that
    // depth, then add the moving people, boats and cars on each frame.
    const fixed=new Set<THREE.Mesh>()
    let key=light.elements.join(',')
    if(perspective&&sun)for(const mesh of meshList){
      const {attributes,index,id}=mesh.geometry, pos=attributes.position
      if(mesh.castShadow&&!(mesh.material instanceof THREE.MeshBasicMaterial)&&
          pos instanceof THREE.BufferAttribute&&pos.usage===THREE.StaticDrawUsage&&pos.count>9000){
        fixed.add(mesh)
        key+='|'+[id,pos.id,pos.version,index?.id,index?.version,...mesh.matrixWorld.elements].join(',')
      }
    }
    if(!fixed.size)this.shadows.depth.fill(Infinity)
    else if(this.fixedDepth&&this.fixedKey===key)this.shadows.depth.set(this.fixedDepth)
    else {
      this.shadows.depth.fill(Infinity)
      for(const mesh of fixed){
        const {index,attributes:{position}}=mesh.geometry
        const shadow=new THREE.Matrix4().multiplyMatrices(light,mesh.matrixWorld)
        const length=index?.count??position.count
        for(let j=0;j<length;j+=3){
          a.fromBufferAttribute(position,index?index.getX(j):j).applyMatrix4(shadow)
          b.fromBufferAttribute(position,index?index.getX(j+1):j+1).applyMatrix4(shadow)
          c.fromBufferAttribute(position,index?index.getX(j+2):j+2).applyMatrix4(shadow)
          triangle(this.shadows,a,b,c,0,-Infinity)
        }
      }
      this.fixedDepth??=new Float32Array(this.shadows.depth.length)
      this.fixedDepth.set(this.shadows.depth)
      this.fixedKey=key
    }
    let id = 0
    for (const mesh of meshList) {
      const { position, color, normal } = mesh.geometry.attributes
      const index = mesh.geometry.index
      const length = index?.count ?? position.count
      const material = mesh.material as THREE.MeshLambertMaterial | THREE.MeshBasicMaterial
      const unlit = material instanceof THREE.MeshBasicMaterial
      const cast = sun && mesh.castShadow && !unlit && !fixed.has(mesh)
      const view = new THREE.Matrix4().multiplyMatrices(project, mesh.matrixWorld)
      const shadow = new THREE.Matrix4().multiplyMatrices(light, mesh.matrixWorld)
      const normals = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)
      if(perspective&&!unlit)localEye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(mesh.matrixWorld.clone().invert())
      for (let j = 0; j < length; j += 3) {
        const k = index ? index.getX(j) : j
        a.fromBufferAttribute(position, k)
        b.fromBufferAttribute(position, index ? index.getX(j + 1) : j + 1)
        c.fromBufferAttribute(position, index ? index.getX(j + 2) : j + 2)
        if (cast) {
          triangle(this.shadows, pa.copy(a).applyMatrix4(shadow), pb.copy(b).applyMatrix4(shadow),
            pc.copy(c).applyMatrix4(shadow), 0, -Infinity)
        }
        if(perspective){
          const ca=projectPoint(pa,a,view.elements,s,camera.near,camera.far)
          const cb=projectPoint(pb,b,view.elements,s,camera.near,camera.far)
          const cc=projectPoint(pc,c,view.elements,s,camera.near,camera.far)
          if(ca&cb&cc)continue
          const clipped=(ca|cb|cc)&3
          // Skip lighting on occluded and subpixel faces. Only allocate a
          // face ID if at least one pixel accepted this depth.
          if(!clipped){
            divide(pa);divide(pb);divide(pc)
            if(!triangle(s,pa,pb,pc,id+1,-Infinity))continue
          }else{
            let polygon=facePoints, count=3
            if(clipped&1){
              count=clipDepth(polygon,count,atNear,camera.near,1)
              polygon=atNear
            }
            if(clipped&2){
              count=clipDepth(polygon,count,atFar,camera.far,-1)
              polygon=atFar
            }
            for(let i=0;i<count;i++)divide(polygon[i])
            let written=false
            for(let i=2;i<count;i++){
              if(triangle(s,polygon[0],polygon[i-1],polygon[i],id+1,-Infinity))written=true
            }
            if(!written)continue
          }
        }
        const r = material.color.r * (color ? color.getX(k) : 1)
        const g = material.color.g * (color ? color.getY(k) : 1)
        const blue = material.color.b * (color ? color.getZ(k) : 1)
        id++
        this.fogged[id]=material.fog===false?0:1
        if (unlit) {
          this.lit[id] = this.shaded[id] = rgb(r, g, blue)
        } else {
          if (normal) n.fromBufferAttribute(normal, k)
          else n.crossVectors(edge.subVectors(b,a),towardEye.subVectors(c,a))
          if(perspective&&n.dot(towardEye.subVectors(localEye,a))<0)n.negate()
          n.applyNormalMatrix(normals)
          if (!perspective && n.dot(eye) < 0) n.negate()
          const up = 0.5 + n.y * 0.5
          const cosine = Math.max(0, n.dot(direction))
          const ar = r * (ground.r + up * (sky.r - ground.r))
          const ag = g * (ground.g + up * (sky.g - ground.g))
          const ab = blue * (ground.b + up * (sky.b - ground.b))
          this.shaded[id] = rgb(ar, ag, ab)
          this.lit[id] = rgb(ar + r * cosine * direct.r, ag + g * cosine * direct.g, ab + blue * cosine * direct.b)
          this.bias[id] = unit * Math.min(5, 1.15 / cosine)
        }
        if(!perspective)triangle(s, a.applyMatrix4(view), b.applyMatrix4(view), c.applyMatrix4(view), id, camera.near)
      }
    }
    const shadow = this.shadows.depth, m = light.multiply(project.invert()).elements
    const fog = scene.fog instanceof THREE.Fog ? scene.fog : null
    const fogColor=fog?rgb(fog.color.r,fog.color.g,fog.color.b):0
    const background = scene.background instanceof THREE.Color ? scene.background : null
    const clear = background ? rgb(background.r, background.g, background.b) | 0xff000000 : 0
    const pixels = new Uint32Array(this.frame.data.buffer)
    for (let y = 0, i = 0; y < s.h; y++) {
      const u0 = m[4]*y + m[12], v0 = m[5]*y + m[13], z0 = m[6]*y + m[14]
      for (let x = 0; x < s.w; x++, i++) {
        const face = s.ids[i]
        if (!face) { pixels[i] = clear; continue }
        const z = s.depth[i]
        const distance=perspective?-1/z:z
        let col = this.lit[face]
        if (col !== this.shaded[face]) {
          const w=perspective?distance:1
          const u = Math.round((u0 + m[0]*x + m[8]*z)*w)
          const v = Math.round((v0 + m[1]*x + m[9]*z)*w)
          if (u >= 0 && v >= 0 && u < shadowSize && v < shadowSize &&
              (z0 + m[2]*x + m[10]*z)*w > shadow[v*shadowSize+u] + this.bias[face]) col = this.shaded[face]
        }
        let alpha = 255
        if (fog && this.fogged[face] && distance > fog.near) {
          const d = Math.min(1, (distance - fog.near) / (fog.far - fog.near))
          const amount=d*d*(3-2*d)
          if(perspective)col=fogMix(col,fogColor,amount)
          else alpha = Math.round(255 * (1 - amount))
        }
        pixels[i] = col | (alpha << 24)
      }
    }
    this.ctx.putImageData(this.frame, 0, 0)
  }

  dispose() {
    this.frame = this.screen = undefined
    this.lit = this.shaded = new Uint32Array(0)
    this.fogged = new Uint8Array(0)
    this.fixedDepth = undefined
    this.bias = this.shadows.depth = new Float32Array(0)
    this.ctx.canvas.width = this.ctx.canvas.height = 1
  }
}
