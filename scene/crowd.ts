import * as T from 'three'
import { bake, block, group, stone, TAU, tube } from './shapes.ts'
import { dressFigure } from './textiles.ts'

// People waiting in pairs share the terrain's draw call. Keep the lakeside
// aisle clear between the grain, pottery and the flowers beside the pier.
export function marketGroups(parent:T.Group) {
  for (const [x,z,yaw,look,size,color] of [
    [-8.5,2.92,.25,3,1,0xbd4728], [-8.43,3.39,3.46,0,.96,0],
    [-4.44,4.32,3.46,1,1,0], [-3.74,4.38,3.84,3,.88,0xf9b82b],
    [-3.54,5.14,1.45,3,1,0x34577a], [-3.12,5.12,-1.34,0,.94,0],
  ]) {
    const figure=group(parent,x,.012,z,yaw)
    figure.scale.setScalar(size)
    if(look<3) dressFigure(figure,look,.55,0x74402b,look+1)
    else tunic(figure,0x86432a,color)
  }
}

function tunic(model:T.Group,skin:number,color:number) {
  for(const side of [-1,1]) {
    block(model,0x334559,side*.035,.106,0,.055,.2,.064)
    block(model,0x452f2a,side*.035,.016,.017,.06,.032,.098)
    block(model,skin,side*.095,.246,0,.045,.131,.049)
    block(model,color,side*.094,.329,0,.059,.088,.072)
  }
  tube(model,color,0,.28,0,.082,.093,.198,7)
  tube(model,0xefb640,0,.206,0,.096,.097,.027,7)
  stone(model,skin,0,.445,.01,.072,.092,.074)
  stone(model,0x2e2021,0,.49,-.016,.084,.065,.081)
}

function shopper(name:string,look:number,skin:number) {
  const model=new T.Group()
  if(look<3) dressFigure(model,look,look===2?.57:.535,skin,look===1?4:1)
  else tunic(model,skin,0x208b87)
  const mesh=bake(model,name)
  const points=mesh.geometry.getAttribute('position') as T.BufferAttribute
  const normals=mesh.geometry.getAttribute('normal') as T.BufferAttribute
  points.setUsage(T.DynamicDrawUsage)
  normals.setUsage(T.DynamicDrawUsage)
  const rest=points.array.slice(), upright=normals.array.slice()
  let lastBow=0,walking=false
  // Distance drives the footfall. Bend at the waist to greet, with both feet
  // planted. Each actor remains one mesh even when the cloth is moving.
  function pose(distance:number,pace:number,bow=0) {
    if(!pace&&!walking&&bow===lastBow)return
    walking=pace>0
    const swing=Math.sin(TAU*distance/.342)*pace
    const lift=Math.cos(TAU*distance/.342)*pace
    const sin=Math.sin(bow),cos=Math.cos(bow)
    for(let i=0;i<rest.length;i+=3) {
      const x=rest[i],y=rest[i+1],z=rest[i+2],side=Math.sign(x)
      if(y>.284) {
        if(bow===lastBow)continue
        points.array[i+1]=.284+(y-.284)*cos-z*sin
        points.array[i+2]=z*cos+(y-.284)*sin
        normals.array[i+1]=upright[i+1]*cos-upright[i+2]*sin
        normals.array[i+2]=upright[i+2]*cos+upright[i+1]*sin
      } else if(y<(look<2?.028:.18)) {
        const weight=1-y/.192
        points.array[i+2]=z+side*swing*.077*weight
        points.array[i+1]=y+Math.max(0,side*lift)*.029*weight
      } else if(look<2) points.array[i+2]=z+(.284-y)*.063*swing
      else if(look===3&&Math.abs(x)>.07) points.array[i+2]=z-side*swing*(.37-y)*.41
    }
    points.needsUpdate=true
    if(bow!==lastBow)normals.needsUpdate=true
    lastBow=bow
  }
  return {mesh,pose}
}

const ease=T.MathUtils.smoothstep
const right=TAU/4

// An easy start and stop, with constant walking speed between them.
function walk(t:number,seconds:number) {
  const u=T.MathUtils.clamp(t/seconds,0,1), edge=.16
  const fromEnd=Math.min(u,1-u)
  const pace=Math.min(1,fromEnd/edge)
  const fraction=pace*(fromEnd-edge*pace/2)/(1-edge)
  return {f:u<.5?fraction:1-fraction,pace}
}

export function marketCrowd(scene:T.Scene,ground:number) {
  const friends=[
    shopper('Kemis by the grain sacks',0,0x84452e),
    shopper('Gabi by the pottery',2,0x683724)
  ]
  const carrier=shopper('Netela and market basket',1,0x743d27)
  const passer=shopper('Shopper in teal',3,0x86432a)
  for(const {mesh} of [...friends,carrier,passer]) {
    mesh.position.y=ground+.012
    scene.add(mesh)
  }
  function animate(seconds:number) {
    // The frozen comparison and reduced-motion views open on the greeting.
    const t=(seconds+4.1)%13
    const approach=walk(t-1,2.42), depart=walk(t-7.6,2.42)
    const f=approach.f-depart.f
    friends.forEach(({mesh,pose},i)=>{
      const sign=i===0?1:-1, length=i===0?.59:.46
      mesh.position.x=(i===0?-7.025:-5.52)+sign*f*length
      mesh.position.z=(i===0?4.602:4.575)+f*.082
      const heading=right*(1-ease(t,0,1))+Math.PI*ease(t,6.55,7.6)-right*ease(t,10.02,11.28)
      mesh.rotation.y=sign*(right+heading)
      const beat=t-i*.54
      const bow=.232*(ease(beat,3.62,4.19)-ease(beat,4.23,4.99))
      pose(length*(approach.f+depart.f),approach.pace+depart.pace,bow)
    })
    // Two separate paths, one along the waterfront and one up the side of
    // the stalls. Turn toward the goods before starting the return trip.
    function shuttle(actor:ReturnType<typeof shopper>,clock:number,
      startX:number,startZ:number,dx:number,dz:number,turn:number) {
      const length=Math.hypot(dx,dz), duration=length/.348, half=duration+1.68
      const time=clock%(half*2), reverse=time>=half, step=time%half
      const {f,pace}=walk(step,duration)
      const amount=reverse?1-f:f
      actor.mesh.position.x=startX+dx*amount
      actor.mesh.position.z=startZ+dz*amount
      const rotation=ease(step,duration,duration+1.68)
      actor.mesh.rotation.y=Math.atan2(dx,dz)+turn*Math.PI*(reverse?1-rotation:rotation)
      actor.pose(f*length,pace)
    }
    shuttle(carrier,seconds+.43,-6.72,5.043,3.38,-.249,1)
    shuttle(passer,seconds+4.36,-2.975,2.53,0,1.72,-1)
  }
  animate(0)
  return {animate}
}
