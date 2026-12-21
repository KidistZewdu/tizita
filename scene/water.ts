import * as T from 'three'
import { rng, TAU } from './shapes.ts'

type Light = 'day' | 'dusk' | 'night'
// First two swatches are lit by the scene, the others are already in reflected light.
function colors(...hex:number[]){ return hex.map(c=>new T.Color(c)) }
const palette = {
  day:   colors(0x38afa8,0x156f88, 0x58b6bb,0x80cfcc,0xd4f6e8, 0xe8bd78,0xfff7cb, 0x145f70,0x48989d,0xb9d6ba,0xd4af83),
  dusk:  colors(0xc8c1e5,0x4269cd, 0x8a7891,0xc5928c,0xffd399, 0xd7866d,0xffdf9c, 0x343e5a,0x735b6b,0xe79365,0xec8151),
  night: colors(0x3f889f,0x0d365e, 0x245274,0x3d7494,0x9ad2e0, 0x457ca3,0xc6e9ea, 0x0a1930,0x26415f,0x516c80,0x996543)
}

// Tall windows, cable lights and the lamps along the quay. Sample a few
// vertical bands instead of drawing the city again in a reflection pass.
const reflected={
  day:colors(0x318ca0,0xb4e3df,0xffefba),
  dusk:colors(0x495578,0x92cee1,0xffb965),
  night:colors(0x0a3156,0x63e6ff,0xffbc58)
}
function waterfrontGlints(){
  const random=rng(1216)
  // x, z, height, first year, completion year, fraction of warm windows
  const sources=[
    [-1,-21,13,2019,2031,.64],[3,-21,16,2025,2036,.56],
    [9,-24.5,29,2030,2048,.8],[18.5,-21.5,20,2027,2044,.2],
    [28.85,-8.4,15,2037,2049,.37],[33.6,-.6,11,2035,2047,.62],
    [11,10.5,2,2033,2033,.28],[16.3,13,7.24,2033,2033,.55],
    [25.2,14.4,7.24,2033,2033,.55],[29.6,12.3,2,2033,2033,.28],
    ...Array.from({length:7},(_,i)=>[16.33+i*1.9,16.46,2.22,2023,2023,.88]),
    [-8.5,-25.75,11.6,2024,2038,.67],[-4.75,-22.35,12,2024,2039,.43],
    [-6.3,4.4,3.5,2023,2034,.82],[-3.3,7.8,2.3,2023,2034,.68],
    [1.7,6.7,4.21,2023,2033,.79],[5.4,8.7,2.6,2023,2033,.45]
  ]
  return sources.flatMap(([x,z,height,start,end,warm])=>{
    const count=height>8?66:height>3?38:16
    return Array.from({length:count},(_,i)=>({
      x,z,height,start,end,v:(i+.5)/count,phase:random()*TAU,
      spread:random()*2-1,w:.2+.66*random(),h:.053+.096*random(),
      tint:random()<warm?2:1
    }))
  })
}

// Two travelling swells crossing a short wind ripple. Keep the displacement
// below the boats' hulls and damp it towards the broad offshore triangles.
function elevation(x:number,z:number,t:number){
  const shore=1-T.MathUtils.smoothstep(Math.max(Math.abs(x),Math.abs(z)),25,51)
  return shore*(.031*Math.sin(.49*x+.88*z-1.67*t)+.016*Math.sin(1.49*z-.42*x+1.84*t)
    +.006*Math.sin(2.81*z+.31*x-2.41*t))
}

// A finer patch at the landing, with increasingly broad facets towards the horizon.
function basin(scene:T.Scene) {
  const random=rng(1710), positions:number[]=[], depths:number[]=[]
  const xs=[-200,-61,-44,-35,...Array.from({length:35},(_,i)=>-28+i*1.7),36,45,62,200]
  const zs=[-200,-61,-41,-33,-30,-28,-26,-24,-22,-20,-18,-16,-14,-11,-8,-6,-4,-2,0,
    ...Array.from({length:41},(_,i)=>1+i*.72),33,38,45,58,80,200]
  const grid=zs.map(z=>xs.map(x=>[x+(random()-.5)*.93,0,z+(random()-.5)*.37]))
  function facet(a:number[],b:number[],c:number[]){
    positions.push(...a,...b,...c)
    const x=(a[0]+b[0]+c[0])/3, z=(a[2]+b[2]+c[2])/3
    const distance=Math.hypot((x-4)*.58,z+4)-10
    depths.push(T.MathUtils.clamp(.15+distance*.049+random()*.125,0,1))
  }
  for(let j=1;j<zs.length;j++)for(let i=1;i<xs.length;i++){
    const a=grid[j-1][i-1], b=grid[j][i-1], c=grid[j][i], d=grid[j-1][i]
    if(random()<.5){facet(a,b,c);facet(a,c,d)}
    else {facet(a,b,d);facet(b,c,d)}
  }
  const geo=new T.BufferGeometry()
  const tint=new T.BufferAttribute(new Float32Array(positions.length),3)
  const points=new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',points)
  geo.setAttribute('color',tint)
  geo.computeVertexNormals()
  const normals=geo.getAttribute('normal')
  if(normals instanceof T.BufferAttribute)normals.setUsage(T.DynamicDrawUsage)
  const surface=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}))
  surface.name='Lake Tana · shallow and deep water'
  surface.receiveShadow=true
  scene.add(surface)
  const mixed=new T.Color()
  function paint(light:Light){
    const [shore,deep]=palette[light]
    depths.forEach((d,i)=>{
      mixed.lerpColors(shore,deep,d)
      for(let j=i*3;j<i*3+3;j++)tint.setXYZ(j,mixed.r,mixed.g,mixed.b)
    })
    tint.needsUpdate=true
  }
  let previous=-Infinity
  function animate(t:number){
    if(previous===t)return
    previous=t
    for(let i=0;i<points.count;i++){
      points.setY(i,elevation(points.getX(i),points.getZ(i),t))
    }
    points.needsUpdate=true
    geo.computeVertexNormals()
  }
  return {paint,animate}
}

// A tapered stroke is four flat triangles. All glints share one dynamic draw call.
function brush(scene:T.Scene,count:number){
  const geo=new T.BufferGeometry()
  const position=new T.BufferAttribute(new Float32Array(count*18),3).setUsage(T.DynamicDrawUsage)
  const tint=new T.BufferAttribute(new Float32Array(count*18),3).setUsage(T.DynamicDrawUsage)
  const index:number[]=[]
  for(let i=0;i<count*6;i+=6)index.push(i,i+1,i+5, i+1,i+2,i+5, i+2,i+4,i+5, i+2,i+3,i+4)
  geo.setIndex(index)
  geo.setAttribute('position',position)
  geo.setAttribute('color',tint)
  const strokes=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  strokes.name='Lake Tana · wakes, reflections and sun glitter'
  strokes.frustumCulled=false
  scene.add(strokes)
  let k=0
  function mark(x:number,z:number,y:number,dx:number,dz:number,wx:number,wz:number,c:T.Color) {
    position.setXYZ(k,x-dx,y,z-dz)
    position.setXYZ(k+1,x-dx*.65+wx,y,z-dz*.65+wz)
    position.setXYZ(k+2,x+dx*.55+wx,y,z+dz*.55+wz)
    position.setXYZ(k+3,x+dx,y,z+dz)
    position.setXYZ(k+4,x+dx*.73-wx,y,z+dz*.73-wz)
    position.setXYZ(k+5,x-dx*.5-wx,y,z-dz*.5-wz)
    for(const end=k+6;k<end;k++)tint.setXYZ(k,c.r,c.g,c.b)
  }
  function finish(t:number){
    for(let i=0;i<k;i++){
      position.setY(i,position.getY(i)+.008+elevation(position.getX(i),position.getZ(i),t))
    }
    // The software renderer reads the entire index buffer, including hidden boats.
    position.array.fill(0,k*3)
    geo.setDrawRange(0,k*2)
    position.needsUpdate=tint.needsUpdate=true
    k=0
  }
  return {mark,finish}
}

export function lake(scene:T.Scene,boats:T.Mesh[]){
  const {paint,animate}=basin(scene)
  const random=rng(7542)
  const waves=Array.from({length:730},(_,i)=>({
    x:random()*56-32,z:random()*36-9,w:.1+random()**2*.74,
    phase:random()*TAU,color:i%9===0?4:i%3===0?3:2
  })).filter(p=>p.z>6 || p.x< -11)
  const glitter=Array.from({length:112},(_,i)=>({
    distance:(i+random())/112, spread:random()*2-1, phase:random()*TAU
  }))
  const windows=waterfrontGlints()
  const {mark,finish}=brush(scene,waves.length+glitter.length+boats.length*56+windows.length)
  const blend=new T.Color()
  let light:Light='day', time=0, year=1950
  paint(light)
  function update(next:Light,at=1950){
    year=at
    if(next!==light){light=next;paint(light)}
  }
  function surface(camera:T.OrthographicCamera|T.PerspectiveCamera){
    const c=palette[light]
    const [,,low,mid,crest,halo,glint,contact,ripple,canvas,ochre]=c
    const e=camera.matrixWorld.elements
    // The right and lake-facing axes in the water plane, with no camera roll.
    const rx=e[0],rz=e[2],lx=-rz,lz=rx
    const perspective=camera instanceof T.PerspectiveCamera
    const sine=perspective?e[9]:Math.max(.1,e[9]), cosine=Math.hypot(e[8],e[10])
    const eyeHeight=Math.max(.01,e[13])
    const spanX=2/camera.projectionMatrix.elements[0], spanY=2/camera.projectionMatrix.elements[5]
    const dx=-40-e[12],dz=-62-e[14]
    const distance=-(dx*lx+dz*lz)
    const sunSlope=(dx*rx+dz*rz)/Math.max(.001,distance)
    const sunX=spanX/spanY<1.25 ? .28 : .104
    for(const wave of waves){
      const phase=wave.phase+time*1.38
      const w=wave.w*(.75+.25*Math.sin(phase))
      mark(wave.x,wave.z+.05*Math.cos(phase),.002,w,-w*.29,.008,.02+w*.03,c[wave.color])
    }
    // A path of increasingly broad, broken highlights under the disc in the sky.
    for(const g of glitter){
      if(perspective&&distance<=0)break
      // Intersect a ray from this highlight's screen row with the water.
      // In perspective the foreground reflections span less of the lake.
      const down=(perspective?g.distance*.75-.21:g.distance*.54)*spanY
      const slope=perspective?sine+down*cosine:sine
      if(slope<=.001)continue
      const depth=perspective?eyeHeight/slope:1
      const width=spanX*depth,height=spanY*depth
      const reach=perspective?depth*(down*sine-cosine):(down-eyeHeight*cosine)/sine
      const pulse=.5+.5*Math.sin(time*1.93+g.phase)
      const spread=(perspective?-reach*sunSlope:sunX*width)+g.spread*(.018+.069*g.distance)*width
      const strength=(1-Math.abs(g.spread))**2*pulse
      const scale=light==='day' ? .91*T.MathUtils.smoothstep(strength,.08,.23) : 1
      if(!scale)continue
      const w=width*(.001+.015*pulse**2)*(.48+.62*g.distance)*scale
      const h=height*(.0006+.0013*pulse)/slope
      blend.lerpColors(halo,glint,Math.min(1,strength*(light==='day' ? .84 : 1.6)))
      mark(e[12]+rx*spread+lx*reach,e[14]+rz*spread+lz*reach,.004,rx*w,rz*w,lx*h,lz*h,blend)
    }
    const shades=reflected[light]
    if(year>=2020)for(const band of windows){
      if(year<band.start)continue
      const x=e[12]-band.x,z=e[14]-band.z
      if(perspective&&x*lx+z*lz<=0)continue
      const growth=band.start===band.end?1:Math.pow(T.MathUtils.clamp((year-band.start)/(band.end-band.start),0,1),.8)
      if(!growth)continue
      // A ray from the eye to the mirrored window intersects y=0 here.
      // Slight lateral drift and varying widths break up the vertical lines.
      const y=band.v*band.height*growth
      const scale=perspective?eyeHeight/(eyeHeight+y):1
      const u=perspective?x*(1-scale):lx*y*cosine/sine
      const v=perspective?z*(1-scale):lz*y*cosine/sine
      const pulse=.5+.5*Math.sin(band.phase+time*2.14+y*.33)
      const reach=band.height>8?1.53:.73
      const slip=reach*scale*(band.spread*.87+.31*Math.sin(band.phase+y+time*1.48))
      const w=band.w*(.4+pulse)*reach*scale
      const h=band.h*(.68+pulse)*scale
      const strength=(.09+.89*pulse**2)*(1-.64*Math.abs(band.spread))
      blend.lerpColors(shades[0],shades[band.tint],strength*(light==='day'?.54:1))
      mark(band.x+u+rx*slip,band.z+v+rz*slip,.013,rx*w,rz*w,lx*h,lz*h,blend)
    }
    for(let i=0;i<boats.length;i++){
      const boat=boats[i]
      if(!boat.visible)continue
      const sail=i===0, ferry=i===3
      const L=sail ? 1.55 : ferry ? 1.85 : 1.19, B=sail ? .515 : ferry ? .68 : .34
      const ax=Math.cos(boat.rotation.y),az=-Math.sin(boat.rotation.y)
      const bx=boat.position.x,bz=boat.position.z
      const rock=Math.sin(time*1.6+i)*.03
      mark(bx,bz,.006,ax*L,az*L,-az*B,ax*B,contact)
      // Reflect a series of heights in y=0, then trace them back to that plane
      // along the viewing ray. Each band slips a little with the waves.
      const rows=sail?34:ferry?13:8
      for(let j=0;j<rows;j++){
        const v=(j+.5)/rows
        const y=v*(sail?3.72:ferry?1.3:.77)
        const slip=Math.sin(j*4.2+time*2.3+i)
        const above=y+boat.position.y+.021*Math.sin(j*3.6+time)
        const hull=y<(sail ? .48 : ferry ? .52 : .22)
        const cloth=Math.max(0,1-(y-.74)/2.78)
        const offset=hull ? 0 : sail ? .08 : ferry ? -.15 : .33
        const x=bx+ax*offset,z=bz+az*offset
        const scale=perspective?eyeHeight/(eyeHeight+above):1
        const slopeX=perspective?(e[12]-x)/(eyeHeight+above):lx*cosine/sine
        const slopeZ=perspective?(e[14]-z)/(eyeHeight+above):lz*cosine/sine
        const size=(hull?L*.91:sail?1.41*cloth:ferry?1.33:.17)*(.91+.13*slip)*scale
        const half=.048*(.7+.28*Math.sin(time*2+j*1.3))*scale
        const dx=rx*slip*(.035+v*.21),dz=rz*slip*(.035+v*.21)
        const tint=hull ? (j===0 ? contact : ripple)
          : sail ? (y<1 ? ochre : canvas)
          : ferry ? (y<.74||y>1.08 ? canvas : contact) : ochre
        blend.lerpColors(tint,ripple,Math.min(1,.72*v+.12+.12*slip))
        mark(x+slopeX*above+dx,z+slopeZ*above+dz,.008,
          ax*size,az*size,slopeX*half,slopeZ*half,blend)
      }
      // Bow wave, short stern trails and a fine line where the hull meets the lake.
      for(let side=-1;side<=1;side+=2){
        for(let j=0;j<7;j++){
          const v=j/6, x=L*(.87-2.36*v)
          const z=side*(B*(.48+2.9*v-1.85*v*v)+rock)
          const w=L*(.13+.06*Math.sin(time*1.76+i+j))
          const slope=side*B*(2.9-3.7*v)/(-2.36*L)
          mark(bx+ax*x-az*z,bz+az*x+ax*z,.012,(ax-az*slope)*w,(az+ax*slope)*w,
            -az*.031,ax*.031,j<2 ? crest : j%2 ? mid : low)
        }
      }
    }
    finish(time)
  }
  return {update,surface,animate(t:number){time=t;animate(t)}}
}
