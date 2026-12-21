import * as T from 'three'
import { rng,tag } from './shapes.ts'

type Light='day'|'dusk'|'night'
type Point=[number,number,number]

// Heights above the podium. The gaps frame the landmark towers and keep
// the north-south avenue and the cross street at z=-28.5 uninterrupted.
const blocks:[number,[number,number][]][]=[
  [-34.45,[[-8.4,14.6],[-5,11.6],[-1.4,13],[2.2,11.6],[8.3,14],[11.8,14.5],[15.6,12.5],[19.2,14.2],[23.4,17.5],[27,13.3],[30.4,11.6]]],
  [-31.2,[[-8,9.6],[-4.4,10.8],[-.7,12.4],[2.7,12],[8,10],[11.3,12.6],[14.6,14.2],[18.2,11.6],[21.8,14.7],[25.1,17.9],[28.7,15.5]]],
  [-25.75,[[-8.5,10.8],[-5.3,13.6],[-1.7,10],[2.2,8.4],[13.8,12.4],[17.1,10],[20.5,11.6],[23.65,14],[26.3,16.1],[28.85,12.7]]],
  [-22.35,[[-8.1,8.4],[-4.75,11],[14,9.7],[22.5,8.5],[25.6,11.9],[28.6,15.5]]],
  [-18.75,[[-7.4,6.8],[-4.25,8.3],[11.9,6.3],[15,7.8],[22.1,7.6],[25.6,10.6],[28.7,12.3]]],
  [-15.4,[[33.6,16.7]]],
  [-12.2,[[26.25,10.1],[28.85,13.5],[33.6,17.3]]],
  [-8.4,[[26.25,8.2],[28.85,14.8],[33.6,12.6]]],
  [-4.5,[[26.25,6.2],[28.85,10],[33.6,11.3]]],
  [-.6,[[26.25,7.8],[28.85,8.9],[33.6,10.5]]],
  [3.2,[[26.25,5.4],[28.85,6.7],[33.6,8.1]]]
]

// Reflected ground, sky, metal, spandrel and vertical trim.
const finishes=[
  [0x154659,0x96ede4,0xfff1d1,0x286479,0xd99254],
  [0x173956,0xa4d2ff,0xe1edf6,0x244870,0x82b7c7],
  [0x153c51,0x85cfe4,0xf2ddbb,0x305668,0xeb9b56],
  [0x343e53,0x8db9da,0xecd4ae,0x35465c,0xcf8056],
  [0x1a3451,0x6eb9df,0xf7eede,0x2b4c65,0xa5d8dc],
  [0x1a4d5a,0xafded6,0xe2ceb2,0x476976,0xae5739]
]
const lampColors=[0xffc46c,0xffdd97,0xa8e0ff,0xffac61].map(c=>new T.Color(c))

// One indexed, flat-shaded mesh per tower. Share the design, including its
// lit panes, across parcels. Faces stay pickable in both rendering paths.
function design(style:number,floors:number){
  const [base,sky,metal,trim,accent]=finishes[style].map(c=>new T.Color(c))
  const rand=rng(3017+style*749+floors*31)
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
  const windows:{index:number;glass:T.Color;lamp:T.Color;early:boolean}[]=[]
  function quad(a:Point,b:Point,c:Point,d:Point,color:T.Color){
    const i=vertices.length/3
    vertices.push(...a,...b,...c,...d)
    for(let j=0;j<4;j++)colors.push(color.r,color.g,color.b)
    indices.push(i,i+1,i+2,i,i+2,i+3)
    return i
  }
  // Local coordinates on each of the four outward-facing curtain walls.
  function face(side:number,x:number,y:number,z:number):Point{
    if(side===0)return [x,y,z]
    if(side===1)return [z,y,-x]
    if(side===2)return [-x,y,-z]
    return [-z,y,x]
  }
  function panel(side:number,x0:number,x1:number,y0:number,y1:number,z:number,c:T.Color){
    return quad(face(side,x0,y0,z),face(side,x1,y0,z),face(side,x1,y1,z),face(side,x0,y1,z),c)
  }
  function slab(x:number,y:number,z:number,w:number,h:number,d:number,col:T.Color){
    const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2,top=y+h
    quad([l,y,f],[r,y,f],[r,top,f],[l,top,f],col)
    quad([r,y,b],[l,y,b],[l,top,b],[r,top,b],col)
    quad([r,y,f],[r,y,b],[r,top,b],[r,top,f],col)
    quad([l,y,b],[l,y,f],[l,top,f],[l,top,b],col)
    quad([l,top,f],[r,top,f],[r,top,b],[l,top,b],col)
    quad([l,y,b],[r,y,b],[r,y,f],[l,y,f],trim)
  }
  function garden(x:number,y:number,z:number,w:number){
    slab(x,y,z,w,.105,.28,accent)
    for(const offset of [-.28,0,.28]){
      const u=x+w*offset,r=w*.2,h=y+.2+rand()*.21
      const leaves=new T.Color(rand()<.48?0x719b3f:0x35705a)
      for(let side=0;side<4;side++){
        const a=face(side,-r,0,r),b=face(side,r,0,r)
        const i=vertices.length/3
        vertices.push(u+a[0],y+.1,z+a[2]*.62,u+b[0],y+.1,z+b[2]*.62,u,h,z)
        for(let j=0;j<3;j++)colors.push(leaves.r,leaves.g,leaves.b)
        indices.push(i,i+1,i+2)
      }
    }
  }

  const level=.84,spire=style===1||style===3
  const first=Math.round(floors*(spire?.58:.71))
  const breaks=spire?[0,first,floors-2,floors]:style===4?[0,floors]:[0,first,floors]
  const fins=style===1||style===4,terrace=style===0||style===5
  const depth=style===2?.86:1
  slab(0,0,0,2.34,.16,depth*2+.16,metal)
  for(let tier=0;tier<breaks.length-1;tier++){
    const start=breaks[tier],end=breaks[tier+1]
    const y0=start*level,y1=end*level
    const w=1.04-tier*(spire?.19:.13),d=depth-tier*(spire?.17:.19)
    const ox=tier*(style===2?-.12:style===5?.1:0)
    const oz=tier*(terrace?-.17:0)
    for(let side=0;side<4;side++){
      const half=side%2?d:w
      const x=[ox,-oz,-ox,oz][side],z=[oz,ox,-oz,-ox][side]+(side%2?w:d)
      const bays=(side%2?3:4)-(tier===2?1:0)
      const shade=[1,.73,.85,1.13][side]
      for(let floor=start;floor<end;floor++){
        const low=floor*level,high=low+level
        const rail=fins?.115:terrace?.21:.17
        const band=terrace||floor===0||floor===end-1?metal:trim
        panel(side,x-half,x+half,low,low+rail,z,band)
        for(let bay=0;bay<bays;bay++){
          const left=x-half+2*half*bay/bays
          const tint=(floor+.5)/floors
          const reflection=Math.abs(tint-.52-.12*bay)<.065
          const glass=base.clone().lerp(sky,tint*tint*.84+.05)
            .multiplyScalar(shade*(.74+.45*rand()+(reflection?.36:0)))
          const index=panel(side,left,left+2*half/bays,low+rail,high,z,glass)
          if(rand()<.25){
            const lamp=lampColors[Math.floor(rand()*lampColors.length)]
            windows.push({index,glass,lamp,early:rand()<.48})
          }
        }
      }
      for(let i=1;i<bays;i++){
        const u=x-half+2*half*i/bays
        const r=fins?.044:.018
        panel(side,u-r,u+r,y0,y1,z+.009,fins?metal:trim)
      }
      const extent=style===3?.33:style===2?.22:.087
      panel(side,x-half,x-half+extent,y0,y1,z+.016,style===4?metal:accent)
      panel(side,x+half-.06,x+half,y0,y1,z+.016,metal)
      if(style===4){
        // Alternating steel braces run from one three-storey bay to the next.
        for(let j=0;j<floors;j+=3){
          const span=(half-.08)*(j%2===0?1:-1)
          const a=j*level,b=(j+3)*level,distance=z+.024
          quad(face(side,-span-.049,a,distance),face(side,-span+.049,a,distance),
            face(side,span+.049,b,distance),face(side,span-.049,b,distance),metal)
        }
      }
    }
    if(terrace){
      for(let j=start+2;j<end;j+=3){
        slab(ox,j*level,oz+d+.045,2*w+.13,.107,.235,metal)
      }
    }
    slab(ox,y1-.054,oz,w*2+.115,.119,d*2+.11,metal)
    if(end<floors&&terrace)garden(ox,y1+.065,oz+d-.115,1.37)
    if(end===floors){
      slab(ox,y1+.065,oz,w*1.79,.09,d*1.81,trim)
      if(spire){
        slab(ox,y1+.155,oz,.77,.39,.8,accent)
        slab(ox,y1+.545,oz,.48,.22,.48,metal)
        slab(ox,y1+.765,oz,.07,1.2,.07,metal)
      }else if(style===4){
        // A raked roof caps the diagonal frame.
        const y=y1+.155
        const a:Point=[-.91,y+.21,.89],b:Point=[.91,y+.89,.89]
        const c:Point=[.91,y+.89,-.89],e:Point=[-.91,y+.21,-.89]
        quad([-.91,y,.89],[.91,y,.89],b,a,trim)
        quad([.91,y,.89],[.91,y,-.89],c,b,accent)
        quad([.91,y,-.89],[-.91,y,-.89],e,c,trim)
        quad([-.91,y,-.89],[-.91,y,.89],a,e,accent)
        quad(a,b,c,e,metal)
      }else{
        slab(ox+.21,y1+.155,oz-.28,.71,.34,.53,accent)
        slab(ox+.21,y1+.495,oz-.28,.77,.06,.59,metal)
        garden(ox-.18,y1+.155,oz+.36,1.1)
      }
    }
  }
  slab(0,.17,depth+.03,.59,.66,.065,trim)
  slab(0,.17,depth+.07,.035,.66,.023,metal)
  slab(0,.83,depth+.085,1.04,.06,.25,accent)
  const geometry=new T.BufferGeometry()
  const color=new T.Float32BufferAttribute(colors,3)
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',color)
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  const height=geometry.boundingBox!.max.y
  function lightWindows(light:Light){
    const gain=light==='night'?7.4:1.95
    for(const {index,glass,lamp,early} of windows){
      const on=light==='night'||light==='dusk'&&early
      const c=on?lamp:glass,k=on?gain:1
      for(let j=0;j<4;j++)color.setXYZ(index+j,c.r*k,c.g*k,c.b*k)
    }
    color.needsUpdate=true
  }
  return {geometry,height,lightWindows}
}

export function district(scene:T.Scene){
  const city=new T.Group()
  city.name='Waterfront business district'
  city.visible=false
  scene.add(city)
  const rand=rng(7011)
  const plans=new Map<number,ReturnType<typeof design>>()
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const towers=blocks.flatMap(([z,row])=>row.map(([x,height])=>{
    const style=Math.floor(rand()*finishes.length)
    const cap=style===1||style===3?1.95:.56
    const floors=Math.max(6,3*Math.round((height-cap)/2.52))
    const key=floors*10+style
    let plan=plans.get(key)
    if(!plan){
      plan=design(style,floors)
      plans.set(key,plan)
    }
    const mesh=new T.Mesh(plan.geometry,material)
    mesh.name='Waterfront high-rise'
    mesh.position.set(x,.84,z)
    // Narrower parcels on both sides of the bridge approach.
    const width=z>-28.5&&x>25?(x>32?.94:.86):1
    mesh.scale.set(width*(.84+rand()*.24),1,.89+rand()*.2)
    mesh.rotation.y=(rand()-.5)*.21
    mesh.castShadow=mesh.receiveShadow=true
    tag(mesh,'solar',0,1,2050)
    city.add(mesh)
    return {mesh,height,scale:height/plan.height,order:height+rand()*14,start:0,duration:0,from:0,to:0}
  }))
  // Infill proceeds in overlapping phases, usually starting with lower
  // buildings. The last two years complete the final group of towers.
  towers.sort((a,b)=>a.order-b.order)
  towers.forEach((tower,i)=>{
    tower.start=2018+Math.floor(i*31/towers.length)
    tower.duration=Math.min(2050-tower.start,tower.height>12?4:2)
  })
  let previous=0,time=0,begin=0,current:Light='day'
  function update(year:number,light:Light,playing=false){
    city.visible=year>=2018
    if(light!==current){
      for(const plan of plans.values())plan.lightWindows(light)
      current=light
    }
    if(year===previous&&playing)return
    const ease=playing&&time>0&&year===previous+1
    begin=time
    previous=year
    for(const tower of towers){
      const {mesh,start,duration}=tower
      const growth=T.MathUtils.smoothstep(year-start+.48,0,duration+.48)
      tower.to=growth*tower.scale
      tower.from=ease&&mesh.visible?mesh.scale.y:tower.to
      mesh.scale.y=tower.from
      mesh.visible=year>=start
    }
  }
  function animate(t:number){
    time=t
    if(!city.visible)return
    const u=t<begin?1:T.MathUtils.smoothstep(t-begin,0,.32)
    for(const tower of towers){
      if(tower.from===tower.to)continue
      tower.mesh.scale.y=T.MathUtils.lerp(tower.from,tower.to,u)
      if(u===1)tower.from=tower.to
    }
  }
  return {update,animate}
}
