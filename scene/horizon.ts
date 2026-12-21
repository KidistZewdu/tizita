import * as T from 'three'
import { bake,group,rod,stone,rng,TAU } from './shapes.ts'
import type { Light } from './atlas'

// Each ridge has its own shadow and sunlit rock colour. Baking the haze
// into these swatches keeps the far silhouettes intact during a dolly.
const sky = {
  day:  {rocks:[0x426c6b,0x8eaa8c, 0x81979b,0xe2b892, 0xccab95,0xffd796],cloud:[0xe3bd99,0xfff5ce],sun:0xfffbd4,halo:0xffb437},
  dusk: {rocks:[0x3d4757,0x8f6963, 0x7b5966,0xe77e50, 0xb05b53,0xffbd65],cloud:[0xb76e66,0xffc680],sun:0xffe280,halo:0xff7b27},
  night:{rocks:[0x0b2234,0x284662, 0x183451,0x3a5d81, 0x253f60,0x517499],cloud:[0x233352,0x526a8b],sun:0xfff6db,halo:0xb9d9ff}
}
type Point=[number,number,number]
function polar(a:number,r:number,h:number):Point{return [Math.sin(a)*r,h,-Math.cos(a)*r]}

function ridges(scene:T.Scene) {
  const rand=rng(4321),positions:number[]=[],facets:number[]=[]
  const sun=new T.Vector3(-.87,.43,.25).normalize()
  const normal=new T.Vector3(),edge=new T.Vector3(),base=new T.Vector3()
  function tri(a:Point,b:Point,c:Point,peak:number){
    positions.push(...a,...b,...c)
    normal.fromArray(b).sub(base.fromArray(a)).cross(edge.fromArray(c).sub(base)).normalize()
    if(normal.y<0)normal.negate()
    const lit=Math.max(0,normal.dot(sun))
    facets.push(Math.min(1,(.06+.16*rand()+lit*.78)*peak))
  }
  const layers:number[]=[]
  for(const [level,radius] of [56,72,91].entries()){
    const n=136+level*20
    const columns=Array.from({length:n},(_,i)=>{
      const a=(i+.5*rand())*TAU/n
      const phase=level*11.44
      const h= Math.sin(a*5+phase)*.217+Math.cos(a*9-phase)*.186+
        Math.cos(17*a+.8*phase)*.13+Math.sin(32*a+.6*phase)*.065+.142*rand()
      const gap=T.MathUtils.smoothstep(Math.cos(a+.54),.96,1)
      const height=(.92+h-.26*gap)*[3.65,6.75,9.6][level]
      const r=radius+rand()*3+1.6*Math.sin(a*3)
      return [polar(a-.047,r-10-rand()*3,-.51),polar(a-.028,r-6-rand()*2,height*(.25+.34*rand())),
        polar(a,r,height),polar(a,r+4,-.61)]
    })
    for(let i=0;i<n;i++){
      const a=columns[i],b=columns[(i+1)%n]
      for(let j=0;j<3;j++){
        tri(a[j],b[j],a[j+1],j===1?1:.56)
        tri(b[j],b[j+1],a[j+1],j===1?1:.55)
      }
    }
    layers.push(facets.length)
  }
  const geo=new T.BufferGeometry()
  const tint=new T.BufferAttribute(new Float32Array(positions.length),3)
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',tint)
  const peaks=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}))
  peaks.name='Layers of the highlands'
  scene.add(peaks)
  return (light:Light)=>{
    const palette=sky[light].rocks.map(c=>new T.Color(c)),t=new T.Color()
    let k=0
    for(let i=0;i<facets.length;i++){
      if(i===layers[k])k++
      t.lerpColors(palette[k*2],palette[k*2+1],facets[i])
      for(let j=i*3;j<i*3+3;j++)tint.setXYZ(j,t.r,t.g,t.b)
    }
    tint.needsUpdate=true
  }
}

function islands(scene:T.Scene){
  const rand=rng(28),g=new T.Group()
  for(let i=0;i<16;i++){
    const a=TAU*(i+rand()*.44)/16
    const island=group(g,...polar(a,37+6*rand(),0),-a)
    island.scale.setScalar(.38+.67*rand())
    island.scale.x*=i%3===0?1.48:i%3===1?.65:1
    stone(island,0xbe9052,0,-.12,0,5.7,.64,2.33)
    stone(island,0x667748,0,.012,0,4.83,.63,2.21)
    for(let j=0;j<6;j++){
      const x=(j-2.5)*1.29+rand(),z=rand()*.91-.61,h=.74+rand()*(1.57-.24*Math.abs(x))
      rod(island,0x573e2e,[x,.08,z],[x-.18,h,z],.087)
      stone(island,j%2?0x346654:0x527348,x-.18,h,z,1.23,.76,.93)
      stone(island,j%2?0x62844f:0x78904a,x-.42,h+.29,z,1.03,.58,.89)
    }
  }
  const groves=bake(g,'Wooded islands')
  groves.castShadow=false
  scene.add(groves)
}

function cloudbank(scene:T.Scene){
  const rand=rng(676),g=new T.Group()
  for(let i=0;i<18;i++){
    const a=(i+.5*rand())*TAU/18
    const cloud=group(g,...polar(a,49+rand()*21,11.9+rand()*7),-a)
    cloud.scale.setScalar(.54+.55*rand())
    if(Math.cos(a+.57)>.967)cloud.position.y+=5
    stone(cloud,0xffffff,0,0,0,11,.55,2)
    for(let j=-3;j<=3;j++){
      const h=(4.5-Math.abs(j))*(.23+.43*rand())
      stone(cloud,0xffffff,j*2.23,.64*h,rand(),2.64+rand(),h,2.14,true)
    }
  }
  const clouds=bake(g,'Clouds over the lake',true)
  clouds.material.fog=false
  scene.add(clouds)
  const {normal,color}=clouds.geometry.attributes
  function update(light:Light){
    const [shadow,lit]=sky[light].cloud.map(c=>new T.Color(c)),t=new T.Color()
    for(let i=0;i<normal.count;i++){
      const sun=normal.getY(i)*.55-normal.getX(i)*.24
      t.lerpColors(shadow,lit,T.MathUtils.clamp(.52+sun,0,1))
      color.setXYZ(i,t.r,t.g,t.b)
    }
    color.needsUpdate=true
  }
  return {update,animate(t:number,eye:T.Vector3){
    clouds.rotation.y=-t*.0018
    // Keep the nearer edge of the cloud bank behind a retreating camera.
    // Expand around the far edge so distant clouds retain their parallax.
    const offset=Math.max(0,Math.hypot(eye.x,eye.z)-36)*.55
    const ratio=offset/Math.max(1,Math.hypot(eye.x,eye.z))
    clouds.position.set(eye.x*ratio,0,eye.z*ratio)
    clouds.scale.set(1+offset/58,1,1+offset/58)
  }}
}

function skyLight(scene:T.Scene){
  const disc=new T.Mesh(new T.SphereGeometry(4.65,48,24),new T.MeshBasicMaterial({fog:false}))
  disc.name='Sun and moon'
  disc.position.set(-40,13,-62)
  scene.add(disc)
  // Thin luminous shells on the WebGL effects layer. The opaque globe
  // is shared with the software renderer and still receives occlusion.
  const glow=Array.from({length:9},(_,i)=>{
    const r=4.9+.56*i+.081*i*i
    const shell=new T.Mesh(new T.SphereGeometry(r,32,18),new T.MeshBasicMaterial({
      transparent:true,opacity:.119*Math.exp(-.26*i),depthWrite:false,
      blending:T.AdditiveBlending,fog:false
    }))
    shell.layers.set(1)
    shell.name='Atmospheric glow'
    disc.add(shell)
    return shell
  })
  const rand=rng(343),stars=new T.Group()
  for(let i=0;i<234;i++){
    const r=.041+.091*rand()**3
    stone(stars,i%2?0xcae4ff:0xffefbc,...polar(rand()*TAU,75,11+rand()*27),r,r,r)
  }
  const starlight=bake(stars,'Constellations',true)
  starlight.material.fog=false
  scene.add(starlight)
  return (light:Light)=>{
    starlight.visible=light==='night'
    disc.material.color.set(sky[light].sun)
    disc.scale.setScalar(light==='night'?.68:1)
    disc.position.y=light==='dusk'?11.3:13
    for(const shell of glow)shell.material.color.set(sky[light].halo)
  }
}

// Wings rotate at shoulder and wrist, with the tips following the downstroke
// a little later. The body and tail bank gently as each flock turns.
function flock(scene:T.Scene){
  const rand=rng(934)
  const birds=Array.from({length:5},(_,k)=>Array.from({length:k%2?4:7},(_,i)=>({
    start:k*TAU/5-.12-.04*i,radius:37+4*rand()+(i%2?1:-1)*1.22*i,
    y:11.06+.99*rand()+.37*(i%3),phase:rand()*TAU,length:.69+rand()*.34,
    speed:k%2?-.053:.049
  }))).flat()
  const geo=new T.BufferGeometry()
  const vertices=new T.BufferAttribute(new Float32Array(birds.length*12*9),3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',vertices)
  const flock=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x344548,side:T.DoubleSide}))
  flock.frustumCulled=false
  flock.name='Birds in flight'
  scene.add(flock)
  function animate(t:number){
    let n=0
    function face(a:Point,b:Point,c:Point){for(const p of [a,b,c])vertices.setXYZ(n++,...p)}
    for(const bird of birds){
      const {radius,y,phase,length,speed}=bird
      const angle=bird.start+t*speed,sign=Math.sign(speed)
      const [x,alt,z]=polar(angle,radius,y+.18*Math.sin(t*.89+phase))
      const flutter=t*5.12+phase,flap=.24+.48*Math.sin(flutter),tip=.52*Math.sin(flutter-.84)
      const yaw=angle+.59*Math.sin(t*.24+bird.start+1.82)
      const ux=Math.cos(yaw),uz=Math.sin(yaw)
      const wing=(u:number,v:number,h:number):Point=>[
        x+length*(u*ux*sign+v*uz),alt+h*length,z+length*(u*uz*sign-v*ux)]
      const nose=wing(.51,0,.08),tail=wing(-.39,0,-.052)
      const chest=wing(.08,0,-.09),back=wing(.1,0,.12)
      for(const side of [-1,1]){
        const root=wing(.18,side*.11,.053),end=wing(-.115,side*.047,.026)
        const a=wing(.2,.49*side*Math.cos(flap),.072+.49*Math.sin(flap))
        const b=wing(-.074,.5*side*Math.cos(flap),.066+.48*Math.sin(flap))
        const tipPoint=wing(-.13,side*(.49*Math.cos(flap)+.55*Math.cos(tip)),.06+.49*Math.sin(flap)+.55*Math.sin(tip))
        face(back,nose,root);face(nose,root,chest);face(root,chest,tail)
        face(root,end,a);face(a,b,end);face(a,b,tipPoint)
      }
    }
    vertices.needsUpdate=true
    geo.boundingSphere=null
  }
  return {animate,update(light:Light){flock.visible=light!=='night'}}
}

export function horizon(scene:T.Scene){
  const mountains=ridges(scene),globe=skyLight(scene),clouds=cloudbank(scene),birds=flock(scene)
  islands(scene)
  function update(light:Light){mountains(light);globe(light);clouds.update(light);birds.update(light)}
  function animate(t:number,eye=new T.Vector3()){clouds.animate(t,eye);birds.animate(t)}
  update('day')
  animate(0)
  return {update,animate}
}
