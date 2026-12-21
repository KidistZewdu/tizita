import * as T from 'three'
import { bake, block, group, part, rng, rod, stone, TAU, tube, tag } from './shapes.ts'
import { acacia, person } from './village.ts'
import { tankwa } from './boats.ts'
import { narga } from './narga.ts'
import { ura, uraRoof } from './ura.ts'

// A compact, navigable interpretation of the lake. Local +Z points at each jetty.
export const sanctuaries = {
  narga:{name:'Narga Selassie',x:-24.6,z:-3.6,level:1.84},
  ura:{name:'Ura Kidane Mehret',x:-19.8,z:-25.6,level:1.25}
}
type Site=keyof typeof sanctuaries
const stairStart=4.97, stairLength=2.61, stairCount=13, deckHeight=.49
const greens=[0x426039,0x72923a,0x8d9d3c,0x416e42,0x668934]
const rocks=[0xa47858,0x695349,0x926a4a,0xcd9863,0x715e4b]

function headland(g:T.Group,site:Site){
  const zege=site==='ura',r=rng(zege?311:918)
  const {level}=sanctuaries[site]
  // Joined rings of rock, warm soil and turf. The stone stair runs down a
  // gentler face on the near shore. The forest continues inland at Zege.
  const count=44
  const outline=Array.from({length:count},(_,i)=>{
    const a=i*TAU/count
    const l=(.75+.62*r()+.28*Math.sin(5*a))*Math.min(1,Math.abs(Math.sin(a))*3)
    return {x:Math.sin(a),z:Math.cos(a),l}
  })
  const rings=[
    [7.86,7.46,-.34,0x896744],[7.34,7.02,.14,0xdfac64],
    [6.82,6.61,level*.31,0xb67e49],[6.66,6.2,level*.64,0x926243],
    [6.13,5.79,level*.81,0x74823b],[5.55,5,level,0x92a84c]
  ]
  const positions=rings.map(([w,d,h],k)=>outline.map(({x,z,l})=>{
    const height=h+(k===5?0:(r()-.5)*.12)
    const u=x*(w+l),v=z*(d+l*.77)
    if(z<=.91||Math.abs(x)>.31)return [u,height,v]
    // Flatten the lip of the bluff and cut the slope below the stair.
    // Compute from the actual shoreline depth, which varies around each ring.
    const edge=stairStart-stairLength/stairCount
    if(k===5)return [u,level,edge]
    const limit=level-(v-edge)*(level-deckHeight)/stairLength
    return [u,Math.min(height,limit-.04),v]
  }))
  for(let k=1;k<rings.length;k++){
    const v:number[]=[]
    for(let i=0;i<count;i++){
      const j=(i+1)%count, a=positions[k-1], b=positions[k]
      v.push(...a[i],...a[j],...b[i],...a[j],...b[j],...b[i])
      if(k===5)v.push(...b[i],...b[j],0,level,0)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
    part(g,geo,rings[k][3],0,0,0)
  }
  if(zege){
    for(let i=0;i<10;i++){
      const x=i*.88,z=-5.4-i*2.22
      stone(g,0x977246,x,-.24,z,6.27,1.37,4.7,true)
      stone(g,0x668941,x,.12,z,5.62,1.36,4.38,true)
      for(let j=0;j<4;j++){
        acacia(group(g,0,.85,0),x+2.17*j-3.25,z+.58*r(),1.04+.86*r(),i*4+j)
      }
    }
  }
  for(const [i,{x,z,l}] of outline.entries()){
    if(z>.86&&Math.abs(x)<.15)continue
    const u=x*(5.52+l),v=z*(5+l*.77)
    const grove=group(g,u,level-.14,v)
    const size=.63+Math.max(0,-z)*1.13+(zege?.32:.05)+.45*r()
    if(z<.73&&i%2===0)acacia(grove,0,0,size,i)
    else if(z<.46&&zege)acacia(grove,.3,-.21,size*.84,i)
    stone(grove,greens[i%5],0,.08,0,1,.3+.54*r(),.94,true)
    for(let j=0;j<3;j++){
      const a=x*(7.08+l)+r()*.64,b=z*(6.74+.77*l)+.26*r()
      stone(g,rocks[(i+j)%5],a,.23,b,.27+.53*r(),.22+.41*r(),.47+.36*r()).rotation.y=i+j
      stone(grove,greens[(i+j)%5],x*.7+r()-.5,-.11,z*.7+r()-.5,.52,.29+.45*r(),.73)
      if(z>.42){
        const px=u+r()-.5,pz=v+.55*r()
        stone(g,j===2?0xffc535:0xe34e26,px,level+.44,pz,.1,.094,.11)
        rod(g,0x71833c,[px,level+.09,pz],[px,level+.42,pz],.024)
      }
    }
    if(i%3===0)for(let j=0;j<10;j++){
      const a=x*(7.7+l)+r()*.73,b=z*(7.45+l*.77)+r()*.7,h=.28+.54*r()
      rod(g,0x75953c,[a,-.14,b],[a+.1,h,b+.08],.028)
      if(j%3===0)stone(g,0x9ea84b,a+.1,h,b+.08,.14,.065,.14)
    }
  }
}

function landing(g:T.Group,glow:T.Group,site:Site){
  const {level}=sanctuaries[site]
  const run=stairLength/stairCount,drop=(level-deckHeight)/stairCount
  if(site==='ura')for(let i=0;i<5;i++){
    block(g,i%2?0xe5b777:0xd8ab6a,0,level+.009,3.185+i*.222,1.07,.026,.217)
  }
  block(g,0xd8ab6a,0,level+.005,4.57,1.4,.04,.84)
  for(let i=0;i<stairCount;i++){
    const z=stairStart+run*i,y=level+.014-drop*i
    block(g,i%2?0xe6bb82:0xf4cf94,0,y*.5,z,1.4,y,run+.006)
    for(const side of [-1,1])block(g,i%2?0xad794d:0xc5935d,side*.73,y*.5+.07,z,.18,y+.14,run)
  }
  for(let j=0;j<16;j++){
    block(g,[0xb8763d,0xbc814b,0xd09352][j%3],0,deckHeight-.049,7.56+j*.166,1.29,.099,.16)
  }
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const x=.582*side,z=7.56+.822*i
    tube(g,0x624532,x,.28,z,.064,.08,1.04,7)
    tube(g,0xe1b26d,x,.71,z,.076,.076,.062,7)
    if(i===0||i===3){
      tube(g,0x573c29,x,.92,z,.097,.094,.24,6)
      tube(g,0xf1b657,x,.92,z,.102,.102,.14,6)
      tube(glow,0xffd370,x,.92,z,.104,.104,.143,6)
    }
  }
  const pilgrim=group(g,0,.493,8.87,-.28)
  person(pilgrim,-.17,0,0,0)
  person(pilgrim,.16,0,.18,2)
  person(g,.08,level+.023,4.65,1)
}

export function monasteries(scene:T.Scene){
  const lights:T.Mesh[]=[],skiffs:T.Mesh[]=[]
  const roofs=[false,true].map(metal=>{
    const roof=bake(uraRoof(metal),metal?'Ura metal roof':'Ura thatch')
    tag(roof,'ura')
    const {x,z,level}=sanctuaries.ura
    roof.position.set(x,level,z)
    scene.add(roof)
    return roof
  })
  for(const id of ['narga','ura'] as const){
    const {name,x,z,level}=sanctuaries[id]
    const land=new T.Group(),glow=new T.Group()
    headland(land,id)
    landing(land,glow,id)
    const church=id==='narga'?narga():ura()
    tag(church,id)
    church.position.y=level
    land.add(church)
    if(id==='narga')for(const [u,v] of [[2.4,2.5],[2.6,-2.2],[-2.6,-2.2],[3.78,.8]]){
      stone(land,0x739640,u,level+.16,v,.52,.49,.48,true)
      stone(land,0xa1a83e,u-.21,level+.25,v+.19,.38,.33,.4)
    }
    const hill=bake(land,name),lamps=bake(glow,name+' landing lights',true)
    hill.position.set(x,0,z)
    lamps.position.copy(hill.position)
    const boat=bake(tankwa(),name+' tankwa')
    tag(boat,'tankwa')
    const side=id==='ura'?-1:1
    boat.position.set(x+side*1.23,.07,z+9.54)
    boat.rotation.y=-1.46
    scene.add(hill,lamps,boat)
    lights.push(lamps)
    skiffs.push(boat)
  }
  return {
    update(year:number,on:boolean){
      for(const lamp of lights)lamp.visible=on
      // An illustrative transition between the earlier and modern coverings.
      roofs[0].visible=year<2000
      roofs[1].visible=!roofs[0].visible
    },
    animate(t:number){
      skiffs.forEach((boat,i)=>{
        boat.position.y=.072+.021*Math.sin(t*1.19+i)
        boat.rotation.x=.02*Math.sin(t*1.42+i*2)
        boat.rotation.z=.016*Math.sin(t*1.27+i)
      })
    }
  }
}
