import * as T from 'three'
import { dressFigure } from './textiles.ts'
import { bake, block, stone, tube, TAU, tag } from './shapes.ts'

const ground = .84, middle = 1.03
const west = -9.72, east = 21.47, turning = .72
const ivory = 0xfff3d6, blue = 0x146cb8, glass = 0x244355

function boulevard() {
  const g = new T.Group()
  // Island planters at the two ends allow vehicles to turn without teleporting.
  for (const x of [west, east]) {
    tube(g, 0x747571, x,.025,middle,1.14,1.14,.048,20)
    tube(g, ivory, x,.081,middle,.319,.34,.088,10)
    tube(g, 0x9b6b43, x,.126,middle,.278,.28,.024,10)
    stone(g, 0x79a446, x,.2,middle,.29,.21,.3)
    stone(g, 0xeaa931, x+.1,.29,middle,.19,.145,.17)
  }
  // Leave the side road and the church steps clear.
  for (const [x1,x2,z,d] of [[-8.15,19.91,2,.414],[-8.11,-2.15,.05,.554],[5.91,19.91,.05,.554]]) {
    block(g,0xdbc295,(x1+x2)*.5,.048,z,x2-x1,.09,d)
    const kerb = z > 1 ? 1.806 : .308
    block(g,ivory,(x1+x2)*.5,.076,kerb,x2-x1,.041,.051)
    for (let x=x1+.45; x<x2-.44; x+=1.8) block(g,0x505658,x,.079,kerb,.85,.046,.055)
  }
  for (const x of [-5.5,.5,6.5]) {
    for (let i=0; i<8; i++) block(g,ivory,x,.054,.415+.18*i,.47,.013,.093)
  }
  return bake(g, 'Promenade and pedestrian crossings')
}

function vehicle(small:boolean) {
  const g = new T.Group()
  const width = small ? .34 : .45, length = small ? .676 : 1.17
  const nose = length*.5, paint = small ? 0x198dc1 : blue
  const wheel = (x:number,z:number) => {
    tube(g,0x292933,x,.089,z,.089,.089,.06,8).rotation.x = Math.PI/2
    tube(g,0xbfc5bf,x,.089,z,.042,.042,.066,6).rotation.x = Math.PI/2
  }
  block(g,paint,0,.184,0,length,.183,width)
  block(g,ivory,0,.265,0,length+.008,.041,width+.012)
  block(g,glass,-.032,.372,0,length-.084,.18,width-.019)
  block(g,small?0x243442:ivory,-.04,.482,0,length-.038,.056,width+.02)
  block(g,0x333b45,nose,.127,0,.035,.049,width)
  if (small) {
    wheel(nose-.024,0)
    block(g,ivory,nose,.225,0,.048,.07,.072)
    block(g,0xf0ad36,-.046,.519,0,.16,.052,.111)
  } else {
    block(g,ivory,nose-.049,.305,0,.145,.047,width)
    block(g,0x4586a2,nose-.056,.377,0,.026,.178,width-.01).rotation.z=.24
  }
  for (const side of [-1,1]) {
    const z = width*side/2
    wheel(-nose+.143,z)
    if (!small) {
      wheel(nose-.176,z)
      block(g,ivory,nose,.205,.15*side,.024,.056,.093)
      for (const x of [-.296,-.034,.237]) block(g,ivory,x,.371,z,.029,.19,.023)
    } else {
      block(g,0x1b3540,-.024,.31,z,.247,.295,.031)
      block(g,0x875440,-.064,.193,z,.167,.051,.047)
    }
    block(g,0xda4937,-nose,.191,.69*z,.019,.066,.054)
  }
  const model=bake(g,small?'Three-wheel taxi':'Blue and white minibus')
  tag(model,small?'taxi':'bus')
  return model
}

// Two straights joined by semicircles. The lanes fan out before each turn.
function circuit(mesh:T.Mesh, distance:number, left:number, right:number, radius:number, z:number, y:number, lane=radius) {
  const length=right-left, half=length+Math.PI*radius
  const d=distance%(2*half), reverse=d>=half, step=d%half
  const sign=reverse?-1:1, heading=reverse?Math.PI:0
  if (step<length) {
    const t=Math.max(0,1-Math.min(step,length-step)/1.5)
    const offset=lane+(radius-lane)*t*t*(3-2*t)
    const slope=(radius-lane)*4*t*(1-t)*(step<length/2?-1:1)
    mesh.position.set(reverse?right-step:left+step,y,z+sign*offset)
    mesh.rotation.y=heading-Math.atan(slope)
  } else {
    const a=heading+(step-length)/radius
    mesh.position.set((reverse?left:right)+Math.sin(a)*radius,y,z+Math.cos(a)*radius)
    mesh.rotation.y=a
  }
}

function walker(i:number) {
  const g = new T.Group(), skin = i%2 ? 0x84442b : 0x653923
  const cloth=[0xfdf6da,0xc54324,0x23898f,0xe6a228,0xf8ebd1,0x484878][i%6]
  const sash=i%3 ? ivory : 0xc65937
  const traditional=i%6<3
  if(traditional){
    dressFigure(g,i%6,.526,skin,i).rotation.y=Math.PI/2
  }else{
  for (const s of [-1,1]) {
    block(g,0x443330,0,.09,s*.036,.054,.18,.048)
    block(g,cloth,0,.281,s*.087,.054,.125,.043)
    block(g,skin,0,.204,s*.087,.04,.055,.038)
  }
  tube(g,cloth,0,.249,0,.068,.092,.211,6)
  tube(g,sash,0,.335,0,.072,.085,.053,6)
  stone(g,skin,0,.421,0,.077,.091,.072)
  if (i%4===0) {
    tube(g,ivory,0,.482,0,.079,.085,.048,7)
    tube(g,0xc28239,0,.553,0,.12,.063,.097,7)
    tube(g,0xffcc73,0,.58,0,.113,.105,.02,7)
  } else stone(g,i%2?0x352622:ivory,-.018,.468,0,.082,.061,.081)
  }
  const mesh=bake(g,'Walk to the market')
  const position=mesh.geometry.getAttribute('position') as T.BufferAttribute
  position.setUsage(T.DynamicDrawUsage)
  const rest=position.array.slice()
  // Keep the single baked mesh per person. Swing each leg from the hip
  // and the opposite arm from the shoulder, lifting the trailing foot.
  function stride(phase:number) {
    const swing=Math.sin(phase), lift=Math.cos(phase)
    for (let k=0; k<rest.length; k+=3) {
      const x=rest[k], y=rest[k+1], z=rest[k+2], side=Math.sign(z)
      if (traditional&&i%6!==2){
        // Sway the gathered skirt as one piece, keeping its border intact.
        if(y<.024)position.array[k]=x+side*swing*.047
        else if(y<.27)position.array[k]=x+(.27-y)*.058*swing
      } else if (y<.15) {
        position.array[k]=x+side*swing*.075
        position.array[k+1]=y+Math.max(0,side*lift)*.027
      } else if (!traditional&&y<.346 && Math.abs(z)>.065 && Math.abs(x)<.031) {
        position.array[k]=x-side*swing*(.346-y)*.33
      }
    }
    position.needsUpdate=true
  }
  return {mesh,stride}
}

export function streetLife(scene:T.Scene) {
  const pavement=boulevard()
  const traffic=[false,false,true,true,true].map(vehicle)
  const walkers=Array.from({length:15},(_,i)=>walker(i))
  scene.add(pavement,...traffic,...walkers.map(w=>w.mesh))
  let modern=false
  function animate(t:number) {
    if (modern) traffic.forEach((v,i)=>{
      if (v.visible) circuit(v,[5.7,54.5,16.2,28.35,41.37][i]+t*1.25,west,east,turning,middle,ground+.048,.412)
    })
    walkers.forEach(({mesh,stride},i)=>{
      if (!mesh.visible) return
      const south=i<9, market=i<12
      const left=south?-7.76:market?-7.82:6.15, right=south?16.28:market?-2.52:14.15
      const radius=south?.123:.173
      const fraction=south?(i+.46)/9:((i%3)+.34)/3
      const speed=south?.314:market?.287:.342, travel=t*speed
      const phase=TAU*travel/.334+i*1.53
      const offset=2*(right-left+Math.PI*radius)*fraction
      const y=ground+(modern?.093:.003)+.008*Math.cos(phase)**2
      circuit(mesh,travel+offset,left,right,radius,south?2:.05,y)
      stride(phase)
    })
  }
  function update(year:number) {
    modern=year>=1980
    pavement.visible=modern
    traffic.forEach((v,i)=>{ v.visible=modern && (i<2 || year>=2000) })
    walkers.forEach(({mesh},i)=>{ mesh.visible=i<12 || modern })
    animate(0)
  }
  update(1950)
  return {update,animate}
}
