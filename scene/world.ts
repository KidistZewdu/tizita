import * as T from 'three'
import { streetLife } from './streetLife.ts'
import { marketCrowd, marketGroups } from './crowd.ts'
import { lake } from './water.ts'
import type { Light } from './atlas'
import { block,tube,stone,rod,part,group,rng,bake,TAU,tag } from './shapes.ts'
import { acacia,palm,person,settlement } from './village.ts'
import { church } from './church.ts'
import { monasteries } from './monasteries.ts'
import { wharf } from './wharf.ts'
import { district } from './district.ts'
import { crowns } from './crowns.ts'
import { marina } from './marina.ts'
import { boulevard } from './boulevard.ts'
import { airliner } from './airliner.ts'
import { sailboat,market,tankwa,ferry } from './boats.ts'
import { building,plan,sites,type Pattern } from '../lib/model.ts'

const shore=[
  [-12,-10],[-8,-13],[-3,-15],[5,-16],[17,-17],[25,-14],[30,-4],[32,11],[24,15],
  [18,13],[15,10.5],[12,9.7],[10.7,7.4],[8.5,6.4],[5.8,6],[2.6,7.3],[-.85,6.35],[-3.4,5.58],
  [-6.2,6.22],[-8.6,5.13],[-9.8,3.4],[-12.25,2],[-13.8,-.4],[-13,-4.8],[-13.7,-7]
]
function rim(g:T.Group,scale:number,alt:number,c:number){
  const points=shore.map(([x,z])=>new T.Vector2((x-4)*scale+4,-z*scale))
  const geo=new T.ExtrudeGeometry(new T.Shape(points),{bevelEnabled:false,depth:.27})
  part(g,geo,c,0,alt-.27,0).rotation.x=-Math.PI/2
}
const ground=.84
export const landmarks = {
  church: [0,7.94,-3.13], market: [-6.25,3.0,3.53], boat: [-1.77,1.03,10.55],
} as const
export type Place = keyof typeof landmarks

function peninsula(){
  const terrain=new T.Group()
  rim(terrain,1.205,.018,0x5dbfbd)
  rim(terrain,1.135,.035,0x86cec0)
  rim(terrain,1.09,.18,0xe5bf80)
  rim(terrain,1.068,.43,0xc9945a)
  rim(terrain,1.034,.665,0xb87948)
  rim(terrain,1,ground,0xe8b771)
  const g=group(terrain,0,ground,0)
  const rand=rng(173)
  for(let i=7; i<shore.length; i++){
    const [x,z]=shore[i], [nx,nz]=shore[(i+1)%shore.length]
    for(let j=0;j<9;j++){
      const t=rand(), a=x+(nx-x)*t,b=z+(nz-z)*t
      if(Math.abs(a+3.3)<.85)continue
      const rock=[0x865637,0x9b765a,0x716555,0xc0966d,0xce8b55][Math.floor(rand()*5)]
      stone(g,rock,a+(a-4)*.076,-.585,b*1.09,.13+rand()*.38,.13+rand()*.28,.29+rand()*.36).rotation.y=j
      if(j<5){
        stone(g,rand()<.5?0x97a83e:0x77984c,a,.05,b,.25+rand()*.53,.15+rand()*.24,.23+rand()*.6)
        if(j===1)for(let k=0;k<9;k++){
          const u=a+(a-4)*.1+rand()*.4,v=b*1.125+rand()*.35
          rod(g,0x7b9c4f,[u,-.92,v],[u+.08,-.55+rand()*.35,v],.035)
        }
      }
    }
  }
  for (let k=0;k<125;k++){
    const x=rand()*29-10,z=rand()*16-11
    if((x<0&&z< -9)|| Math.abs(z-.9)<1.1 || Math.abs(x-4.45)<1.1)continue
    stone(g,[0xeec481,0xf4ce94,0xd3ab5a,0xdab777][k%4],x,.005,z,.36+rand()*.74,.009,.45+rand()*.58)
  }
  for(let i=0;i<30;i++){
    const x=rand()*36-11,z=-15-rand()*3.5
    stone(g,leaves[i%5],x,-.4,z,2+rand()*3,1+rand()*1.6,2.6,true)
    if(i%2===0)acacia(g,x,z+.2,1.3,i)
  }

  // A low, planted rise supports the church above the shoreline.
  const hill=group(g,0,0,-3.13)
  hill.scale.z=.86
  tube(hill,0xad8043,0,.145,0,3.64,3.77,.3,15)
  tube(hill,0x96ad55,0,.42,0,3.43,3.7,.29,15)
  tube(hill,0xf1c178,0,.59,0,3.07,3.23,.12,15)
  const sanctuary=church()
  tag(sanctuary,'church')
  sanctuary.position.y=.65
  sanctuary.scale.z=1/.86
  sanctuary.rotation.y=-.29
  hill.add(sanctuary)
  for(let i=0; i<6; i++)block(hill,0xf6ce8f,0,.58-i*.096,2.99+i*.135,1.3,.16,.19)
  for(let i=0;i<36;i++){
    const a=.25+(TAU-.5)*i/35
    stone(hill,leaves[i%5],Math.sin(a)*3.38,.47,Math.cos(a)*3.38,.34,.27+.18*rand(),.4)
  }
  const stalls=market()
  tag(stalls,'market')
  stalls.position.set(-5.73,0,3.5)
  g.add(stalls)
  marketGroups(g)
  // Preserve the existing tree and shrub placements. The original crowd
  // consumed two random coordinates for each of its 22 shoppers.
  for(let i=0;i<44;i++)rand()
  const palms=[[-11.4,1.4],[-10.48,2.13],[-8.6,4.32],[-8.12,2.3],[-2.35,4.6],[-1.5,5.4],[2.27,5.96],[4.23,4.76],[6,5.2],[9.15,5.42],[10.83,5.62],[12.7,8.4],[19.45,8.92],[3.75,-1.8],[3.92,-5.4],[3.55,-8.7],[-3.89,-3.32],[2.45,2.84]]
  palms.forEach(([x,z],i)=>palm(g,x,z,.67+rand()*.72,i))
  const trees=[[-10.5,3.4],[-10.96,-2.12],[-11.8,-3.53],[-11.4,-5.9],[-10.32,-8.8],[-8.3,-10.2],[-6,-11.5],[-3.75,-5.9],[3.2,-5.35],[1.35,-6.2],[-1.47,-6.35],[-3.8,-1.3],[3.32,-1.2],[-.4,4.21],[3.27,4.16],[8.62,4.06],[11.94,3.7],[8.6,-3.72],[15,8.73],[16.8,10.2],[19.5,10.8]]
  trees.forEach(([x,z],i)=>acacia(g,x,z,.72+rand()*.69,i))
  for(let i=0;i<100;i++){
    const x=-11+rand()*22,z=rand()*9-5.5
    if(Math.abs(z-.97)<1.35||Math.abs(x-4.45)<1.2) continue
    stone(g,0x959f44,x,.085,z,.25,.16,.19)
  }
  const pier=group(terrain,-3.38,0,5.46)
  tag(pier,'wharf',0,1,1950)
  for(let i=0;i<=23;i++)block(pier,i%3?0xb97841:0x945634,0,.87-.01*i,i*.218,1.35,.12,.21)
  for(let i=0;i<6;i++)for(const side of [-1,1]){
    const x=side*.64, z=i*1.012
    tube(pier,0x65452c,x,.46,z,.076,.096,1.32,7)
    if(i<5)rod(pier,0xd79e60,[x,1.06,z],[x,1.06,z+1.012],.036)
  }
  for(let i=0;i<3;i++) block(pier,0xcc894d,-.36,.87,3.4+i*.41,.33,.37,.35)
  person(pier,.19,.76,4.4,3)
  // A flowering border runs along the paths to the market and the landing.
  gardens(g)
  // The eastern end of the model is a wooded headland, beyond the building sites.
  const grove=rng(226)
  for(let i=0;i<43;i++){
    const x=20.2+grove()*7.8,z=-11+grove()*21
    if(Math.abs(z-1)<1.6&&x<23 || Math.abs(z+7.55)<.95&&x<21)continue
    stone(g,i%2?0x91aa54:0xa8b958,x,.07,z,1.5,.24+grove()*.68,1.7,true)
    if(i%2)acacia(g,x,z,.85+grove()*.76,i)
  }
  return bake(terrain,'Shore, market and sanctuary')
}
function gardens(g:T.Group) {
  const r=rng(158)
  // Clusters of petals, warm grass blades and papyrus umbrellas, in world space.
  for (const [x,z] of [[-7.92,4.71],[-4.45,5.62],[-2.17,5.29],[1.9,6.17],
       [4.7,5.33],[8.16,5.73],[-10.8,2.13],[.5,3.91],[11.82,7.9],[-10.5,-3.1],[-3.63,-.9]]) {
    for (let j=0;j<8;j++){
      const a=x+.8*r()-.4,b=z+.62*r()-.31,h=.16+.27*r()
      stone(g,j%2?0x637d39:0x6c9542,a,h*.55,b,.27,h*.72,.29)
      if(j%3)stone(g,j%2?0xd94f32:0xffbe25,a,h*1.23,b,.13,.083,.145)
      else stone(g,0xb7b447,a,h*.88,b,.065,h*.7,.049).rotation.z=.58
    }
  }
  for (const [x,z] of [[-11.45,4.1],[-8.45,6.6],[-.47,7.88],[5.7,7.48],[9.45,8.06],[13.87,12.4]]) {
    for(let i=0;i<16;i++){
      const u=x+r()*.85,v=z+r()*.5,lean=(r()-.5)*.29,h=.43+r()*.61
      rod(g,i%2?0x96a835:0x67833a,[u,-.83,v],[u+lean,h-.81,v+.09],.029)
      if(i%3===0)stone(g,0xd0ad50,u+lean,h-.81,v+.09,.106,.059,.106)
    }
  }
}
const leaves=[0x527a46,0x88a450,0x547849,0x74a452,0x99a549]

function streets(modern:boolean){
  const district=new T.Group(),g=group(district,0,ground,0)
  const road=modern?0x747571:0xf4d498
  block(g,road,6,.024,1.03,33,.042,modern?1.64:1.27)
  block(g,road,4.49,.026,-7.08,modern?1.69:1.29,.044,14.98)
  block(g,road,5.9,.023,-7.55,30,.04,1.23)
  if(modern){
    for(let i=0;i<33;i++)block(g,0xffedb7,-10+i,.059,1.04,.47,.012,.049)
    for(let i=0;i<14;i++)block(g,0xffedb7,4.49,.059,-1-i,.052,.012,.48)
    for(let i=0;i<11;i++){
      const x=i*3.1-9
      tube(g,0x504938,x,.85,.05,.023,.041,1.62,6)
      block(g,0x4c4f48,x,1.65,.16,.05,.05,.37)
      block(g,0xffdd9a,x,1.64,.35,.1,.069,.18)
    }
  }
  return bake(district,'Streets')
}

function lanterns(levels:number[],year:number) {
  const g=new T.Group()
  const honey=0xffce69, saffron=0xfc913c
  const rnd=rng(623)
  sites.forEach(([x,z],i)=>{
    if(!levels[i])return
    const house=group(g,x,ground,z,year<1975?Math.sin(6.7*i)*.38:0)
    const kind=building(i,levels[i],year)
    if(kind==='tukul'){
      block(house,saffron,0,.63,1.022,.19,.57,.024)
    }else if(kind==='cottage'){
      block(house,honey,.69,.78,1.03,.31,.32,.022)
      block(house,saffron,-1.161,.8,.12,.015,.36,.32)
    }else{
      for(let j=0;j<levels[i];j++){
        const y=j*.87+.445
        for (const face of [-1,1]) for (const column of [-1,0,1]){
          if(rnd()>.52)block(house,rnd()>.5?honey:saffron,column*.65,y,face*1.029,.424,.239,.012)
          if(rnd()>.56)block(house,honey,face*1.157,y,column*.52,.016,.214,.33)
        }
      }
    }
  })
  for(let i=0;i<11;i++){
    const x=i*3.1-9
    if(year>=1980)stone(g,0xffde84,x,ground+1.62,.35,.13,.078,.14)
    if(i<6)for(const side of [-1,1])stone(g,0xffda70,-3.38+side*.64,1.16,5.46+i*1.012,.058,.08,.058)
  }
  for(let i=0;i<12;i++){
    const a=TAU*i/12+.23
    stone(g,honey,Math.sin(a)*2.02,3.18,-3.13+Math.cos(a)*2.02,.053,.108,.053)
    const xx=-8+i*.417
    stone(g,i%3?honey:saffron,xx,1.79,4.4,.05,.074,.05)
    stone(g,i%3?honey:saffron,-2.67+rnd()*.42,.052,9.75+rnd()*2.3,.08+rnd()*.19,.016,.034)
  }
  const mesh=bake(g,'Lanterns and windows',true)
  mesh.userData.ignorePick=true
  return mesh
}

export function makeWorld(scene:T.Scene) {
  const base=peninsula()
  const sanctuaries=monasteries(scene)
  const landing=wharf(scene)
  const boats=[sailboat(),tankwa(),tankwa(),ferry()].map((g,i)=>bake(g,'Boat '+i))
  const points=[[-9.5,12, .5],[-1.86,9.76,-.37],[4.4,13.5,.35],[1.75,9.46,.1]]
  for (let i=0;i<boats.length;i++){
    tag(boats[i],i===0?'sailboat':i===3?'ferry':'tankwa',i)
    boats[i].position.set(points[i][0],.07,points[i][1])
    boats[i].rotation.y=points[i][2]
  }
  const roads=[streets(false),streets(true)]
  scene.add(base,...boats,...roads)
  const water=lake(scene,boats)
  const traffic=streetLife(scene)
  const shoppers=marketCrowd(scene,ground)
  const homes=settlement(scene,sites,ground)
  const skyline=[boulevard(scene),district(scene),crowns(scene),marina(scene),airliner(scene)]
  const layers=new Map<string,ReturnType<typeof bake>>()
  function update(year:number,pattern:Pattern,demand:number,light:Light,playing=false) {
    const model=plan(year,pattern,demand)
    roads[0].visible=year<1980
    roads[1].visible=!roads[0].visible
    boats[3].visible=year>=1980
    boats[2].visible=!boats[3].visible
    traffic.update(year)
    landing.update(year)
    sanctuaries.update(year,light!=='day')
    water.update(light,year)
    for(const layer of skyline)layer.update(year,light,playing)
    homes.update(model.floors,year,playing&&light==='day')
    for(const lights of layers.values())lights.visible=false
    if(light==='day')return
    const stamp=[year,model.floors].join()
    const selected=layers.get(stamp)??lanterns(model.floors,year)
    if(!selected.parent)scene.add(selected)
    selected.visible=true
    layers.delete(stamp)
    layers.set(stamp,selected)
    if(layers.size>2){
      const oldest=layers.keys().next().value!
      const old=layers.get(oldest)!
      scene.remove(old)
      old.geometry.dispose()
      old.material.dispose()
      layers.delete(oldest)
    }
  }
  return {update,surface:(camera:T.OrthographicCamera|T.PerspectiveCamera)=>water.surface(camera),animate(t:number){
    for(const layer of skyline)layer.animate(t)
    traffic.animate(t)
    homes.animate(t)
    sanctuaries.animate(t)
    shoppers.animate(t)
    boats.forEach((b,i)=>{
      const drift=t*.12+i
      b.rotation.z=Math.sin(t*1.34+i)*.019
      b.rotation.x=Math.sin(t*1.19+i)*.014
      b.rotation.y=points[i][2]+.054*Math.sin(drift+.6)
      b.position.y=.068+Math.sin(t*.95+i)*.036
      const swing=i===2?2:i===0?.46:.15
      b.position.x=points[i][0]+Math.sin(drift)*swing
      b.position.z=points[i][1]+Math.cos(drift*1.08)*swing*.24
    })
    water.animate(t)
  }}
}
