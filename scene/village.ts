import * as T from 'three'
import { building } from '../lib/model.ts'
import { dressFigure } from './textiles.ts'
import { bake,group,block,part,tube,stone,rod,rng,TAU,tag } from './shapes.ts'
const leaves=[0x5f8144,0x6d994f,0x466f47,0x92a546,0x9daa47]
const bark=0x755338
export function acacia(parent:T.Group,x:number,z:number,size:number,k:number) {
  const g=group(parent,x,0,z,k*1.4)
  g.scale.setScalar(size)
  const c=leaves[Math.abs(k)%5]
  rod(g,bark,[0,-.1,0],[.13,1.36,0],.115)
  for(let i=0;i<3;i++){
    const a=i*TAU/3, u=Math.cos(a)*.62, v=Math.sin(a)*.62
    const h=1.4+(i%2)*.28
    rod(g,bark,[.08,.7,0],[u,h,v],.07)
    stone(g,i===0?0x365d42:c,u,h,v,1.03,.48,.88,true).rotation.y=a
  }
  stone(g,leaves[(k+1)%5],.08,1.93,0,1.08,.5,.96,true).rotation.y=k
}
export function palm(parent:T.Group,x:number,z:number,size:number,k:number) {
  const g=group(parent,x,0,z,k)
  g.scale.setScalar(size)
  rod(g,0x9d7043,[0,-.07,0],[.16,1.2,.02],.113)
  rod(g,0x876447,[.16,1.19,.02],[.23,2.35,.01],.092)
  tube(g,0x745534,.23,2.36,0,.19,.086,.44,7)
  for(let i=0;i<10;i++){
    const a=i*2.4, h=i%3*.22, r=1.32-.3*h
    const p=group(g,.23,2.5,0,a)
    const geo=new T.BufferGeometry()
    const mid=[r*.51,.22+h,0], end=[r,-.5+1.7*h,0],side=[r*.45,.07+h,.26],start=[0,0,0]
    geo.setAttribute('position',new T.Float32BufferAttribute([
      ...start,...side,...mid,...mid,...side,...end,
      ...start,...mid,side[0],side[1],-.26,...mid,...end,side[0],side[1],-.26],3))
    part(p,geo,leaves[(i+k)%5],0,0,0)
  }
}

// Reuse small patterned surfaces. The whole district is rebuilt as the time
// ruler moves, so avoid creating a separate object for each straw or window.
function surface(vertices:number[]){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.computeVertexNormals()
  return geo
}
function thatchCourses(){
  const rand=rng(9831)
  const strips:number[][]=[[],[],[],[]]
  const count=32
  for(let j=0;j<3;j++){
    const y=1.19+j*.35, r=1.32-j*.405
    for(let k=0;k<count;k++){
      const a=(k+j*.5)*TAU/count, b=a+TAU/count
      const lo=y+rand()*.064, hi=y+.41
      const low=(t:number)=>[Math.sin(t)*r,lo,Math.cos(t)*r]
      const high=(t:number)=>[Math.sin(t)*(r-.44),hi,Math.cos(t)*(r-.44)]
      const v=strips[Math.floor(rand()*4)]
      v.push(...low(a),...low(b),...high(a),...high(a),...low(b),...high(b))
    }
  }
  return strips.map(surface)
}
const straw=thatchCourses()
function tukul(g:T.Group,i:number){
  const clay=i%3===0?0xd69761:0xf1c68a
  const timber=0x643c2c
  tube(g,0x996047,0,.17,0,.996,1.023,.34,12)
  tube(g,clay,0,.76,0,.96,.99,1.06,12)
  tube(g,0xffe4ae,0,.405,0,.993,1,.095,12)
  block(g,timber,0,.57,.965,.48,.99,.069)
  block(g,0x302f27,0,.56,1,.31,.8,.03)
  block(g,0xe9b778,0,.09,1.033,.58,.18,.28)
  block(g,0xffde9d,0,1.06,.977,.6,.065,.091)
  for(const s of [-1,1]){
    block(g,timber,s*.958,.799,0,.055,.31,.29)
    block(g,0xe9bc7e,s*.985,.612,0,.095,.068,.36)
  }
  // Set the poles on either side of the entry, leaving the lantern clear.
  for(let j=0; j<8; j++){
    const a=(j+.5)*TAU/8
    rod(g,0x956139,[Math.cos(a),.12,Math.sin(a)],[Math.cos(a),1.27,Math.sin(a)],.038)
  }
  const tones=i%2 ? [0xd08036,0xdd8e45,0xeea14a,0xc66c2e] : [0xe2a44f,0xf2b559,0xf9c877,0xdf9644]
  // A dark inner cone fills the gaps under the staggered eaves.
  tube(g,0xa56633,0,1.741,0,.062,1.264,1.052,16)
  straw.forEach((geo,k)=>part(g,geo,tones[k],0,0,0).rotation.y=i*.37)
  tube(g,0x754729,0,2.23,0,.16,.211,.075,9)
  tube(g,0xa4592d,0,2.35,0,.049,.155,.21,8)
  tube(g,timber,0,2.446,0,.039,.059,.128,6)
}
function cottage(g:T.Group,i:number) {
  const c=[0xcf613d,0xd6804b,0x548380,0xbd4e32,0xde8246][i%5]
  const shutter=[0x267170,0xa3472c,0x357887][i%3]
  block(g,0xb37b55,0,.1,0,2.25,.2,2)
  block(g,[0xf6deb1,0xe5ad72,0xffe5bf][i%3],0,.79,0,2.25,1.18,2)
  for (const sign of [-1,1]) {
    block(g,0x233e43,sign*.69,.78,1,.39,.46,.04)
    block(g,0x294548,sign*1.128,.78,.12,.039,.52,.47)
    block(g,0xffe6b5,sign*.69,.541,1.038,.565,.058,.112)
    for(const s of [-1,1])block(g,shutter,sign*.69+s*.254,.78,1.041,.111,.47,.065)
    block(g,c,0,1.66,sign*.585,2.51,.105,1.405).rotation.x=sign*.46
    block(g,0xffe0a2,0,1.301,sign*1.19,2.48,.096,.071)
    for(let k=0;k<7;k++){
      block(g,i%5===2?0x94bbb1:0xe9ad78,-1.17+k*.39,1.72,sign*.61,.032,.038,1.39).rotation.x=sign*.46
    }
  }
  const wall=new T.Shape()
  wall.moveTo(-1.08,0); wall.lineTo(0,.59); wall.lineTo(1.08,0); wall.closePath()
  part(g,new T.ExtrudeGeometry(wall,{depth:2.26,bevelEnabled:false}),0xeab57e,1.13,1.35,0).rotation.y=-Math.PI/2
  block(g,0x53372d,0,.62,1,.484,1,.056)
  block(g,shutter,0,.61,1.033,.354,.868,.023)
  block(g,0xdaaf7b,0,.097,1.105,.663,.194,.248)
  block(g,0x784631,0,1.977,0,2.63,.08,.1)
}

// One geometry per layer covers all four faces of a storey. Its openings
// share the same centres as the illuminated panes in the evening scene.
function windows(lo:number,hi:number,offset:number){
  const v:number[]=[]
  for(const face of [-1,1]) for(const column of [-1,0,1]) {
    const x=column*.65, z=column*.52, front=face*(1+offset), side=face*(1.125+offset)
    const a=x-.255, b=x+.255, u=z-.202, w=z+.202
    v.push(a,lo,front,b,lo,front,b,hi,front,a,lo,front,b,hi,front,a,hi,front)
    v.push(side,lo,u,side,hi,u,side,hi,w,side,lo,u,side,hi,w,side,lo,w)
  }
  return surface(v)
}
const panes=windows(.197,.672,.009)
const transoms=windows(.594,.65,.015)
const solarCells=surface(Array.from({length:6},(_,k)=>{
  const x=(k%2)*.465-.45,z=Math.floor(k/2)*.36-.526
  const u=x+.43, v=z+.334
  return [x,0,z,x,0,v,u,0,v,x,0,z,u,0,v,u,0,z]
}).flat())

function roofGarden(g:T.Group,i:number,h:number){
  const s=i%2?1:-1
  block(g,0x95ab60,0,h+.067,0,2.035,.085,1.802)
  const solar=group(g,s*.436,h+.293,i%3===1?.105:-.16,i%3===0?Math.PI/2:0)
  block(solar,0x635845,0,-.061,-.395,.77,.278,.073)
  block(solar,0x635845,0,-.15,.435,.77,.099,.073)
  block(solar,0xa4c9c6,0,0,0,.974,.048,1.129).rotation.x=.24
  part(solar,solarCells,i%2?0x205667:0x254567,0,.028,.007).rotation.x=.24
  const x=-s*.651
  block(g,0xcb8755,x,h+.136,0,.53,.124,1.544)
  for(let j=0;j<3;j++){
    const r=j===1?.328:.262
    stone(g,[0x447150,0x689344,0x829e4a][(j+i)%3],x,h+.226,.502-j*.502,r,r,r)
  }
}
function apartment(g:T.Group,i:number,levels:number,future:boolean){
  const h=levels*.87
  const c=[0xe5bb85,0xf1d7ab,0xc77b5a,0xe2ae68,0xffede0,0xc3dad1,0xf7ddab][i%7]
  const trim=[0x297777,0xb14c30,0x8f4632,0xa65c35,0x47797c,0x327065,0xbf5b33][i%7]
  const glass=future?0x28535d:0x28444c
  const shade=i%2?1:-1
  block(g,c,0,h/2,0,2.25,h,2)
  block(g,trim,0,.064,0,2.27,.128,2.025)
  block(g,glass,0,.222,1.016,.505,.442,.022)
  block(g,trim,0,.707,1.109,i%3===0?1.936:.91,.083,.365).rotation.x=.19
  // Narrow vertical fins break up the horizontal slabs without hiding panes.
  block(g,trim,-shade*1.016,h*.5,1.041,.133,h,.111)
  if(i%3===1)block(g,trim,-shade*1.146,h*.5,-.884,.101,h,.181)
  for(let j=0; j<levels; j++){
    const y=j*.87
    part(g,panes,glass,0,y,0)
    part(g,transoms,future?0x78b5b7:0x668e8e,0,y,0)
    block(g,0xffebc9,0,y+.831,0,2.339,.091,2.102)
    if(j>0&&i%3!==1){
      const x=shade*(i%3===0?.626:.319), width=i%3===0?.72:1.364
      block(g,0xffe4b6,x,y+.015,1.116,width,.078,.232)
      block(g,trim,x,y+.144,1.198,width,.191,.062)
      block(g,0xfdd596,x,y+.258,1.198,width+.037,.042,.08)
      if(future&&(j+i)%2===0)stone(g,0x4f8755,x,y+.232,1.114,width*.42,.136,.113)
    }
  }
  block(g,0xb7aba2,0,h+.031,0,2.106,.06,1.856)
  if(future){
    roofGarden(g,i,h)
  } else {
    block(g,c,shade*.5,h+.202,-.53,.78,.354,.62)
    block(g,trim,shade*.5,h+.398,-.53,.849,.062,.721)
    tube(g,0x39494a,-shade*.6,h+.246,-.37,.23,.23,.41)
    tube(g,0x263c45,-shade*.6,h+.473,-.37,.147,.238,.075)
  }
}
// Each plot keeps its current geometry and one alternate for the split view.
// New floors rise above the street during playback. Seeking is instantaneous.
export function settlement(scene:T.Scene,sites:[number,number][],ground:number){
  const district=new T.Group()
  district.name='Modeled building sites'
  district.position.y=ground
  scene.add(district)
  const plots=sites.map(([x,z],i)=>{
    const cache=new Map<string,ReturnType<typeof bake>>()
    let current:ReturnType<typeof bake>|undefined,levels=0,start=0,rise=0
    function update(n:number,year:number,play:boolean,time:number){
      const kind=building(i,n,year),key=kind+n
      let mesh=cache.get(key)
      if(!mesh){
        const p=new T.Group()
        if(kind==='grove'){
          acacia(p,.3,0,.86+(i%4)*.12,i)
          stone(p,0x95ae4b,-.84,.32,.92,.7,.45,.64)
        }else if(kind==='tukul')tukul(p,i)
        else if(kind==='cottage')cottage(p,i)
        else apartment(p,i,n,kind==='solar')
        mesh=bake(p,'Parcel '+i+' '+kind)
        if(kind!=='grove')tag(mesh,kind,i,n)
        mesh.position.set(x,0,z)
        if(cache.size===2){
          for(const [id,old] of cache)if(old!==current){
            district.remove(old)
            old.geometry.dispose()
            old.material.dispose()
            cache.delete(id)
          }
        }
        district.add(mesh)
        cache.set(key,mesh)
      }
      if(!play)rise=0
      if(current!==mesh){
        if(current)current.visible=false
        start=time
        rise=0
        if(play&&current&&n>levels){
          rise=levels?(n-levels)*.87:kind==='tukul'?2.37:kind==='cottage'?2:1.14
        }
        levels=n
        current=mesh
      }
      mesh.visible=true
      mesh.rotation.y=year<1975?Math.sin(6.7*i)*.38:0
      if(!rise)mesh.position.y=0
    }
    function animate(time:number){
      if(!rise||!current)return
      const progress=T.MathUtils.smoothstep(time-start,0,.34)
      current.position.y=-rise*(1-progress)
      if(progress===1)rise=0
    }
    return {update,animate}
  })
  let last=0,time=0
  return {
    update(floors:number[],year:number,play:boolean){
      const forward=play&&year===last+1
      plots.forEach((plot,i)=>plot.update(floors[i],year,forward,time))
      last=year
    },
    animate(t:number){
      time=t
      for(const plot of plots)plot.animate(t)
    }
  }
}

export function person(parent:T.Group,x:number,y:number,z:number,i:number){
  const g=group(parent,x,y,z,i*1.7)
  if(i%5<3){
    dressFigure(g,i%5,.55+(i%3)*.014,i%2?0x74402b:0x8d4c31,i)
    return
  }
  const c=[0xf5f0d4,0xb64a2a,0xf8f2e3,0xfbce51,0x276977,0xe4845a,0xf7e5d1][i%7]
  block(g,0x49372c,0,.1,0,.086,.2,.076)
  tube(g,c,0,.242,0,.068,.096,.22,6)
  stone(g,0x70412a,0,.43,0,.074,.092,.076)
  if(i%2) tube(g,0xf3edae,0,.486,0,.075,.135,.057,7)
}
