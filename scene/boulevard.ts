import * as T from 'three'
import { block, group, part, rng, stone, tube, bake } from './shapes.ts'
import type { Light } from './cinema.ts'

// The new northern district lies beyond the 36 parcels in the housing study.
const outline=[[-11,-15],[-12,-27],[-10,-36.8],[1,-39],[26,-38],[35,-35],
  [36,-28],[36,4],[34,6.7],[31,8],[23,5],[20,-12],[-4,-11]]
function bank(){
  const g=new T.Group(),rand=rng(343)
  for(const [scale,bottom,top,hue] of [[1.06,-.12,.018,0x54b8b2],[1.034,.018,.16,0xd2b27f],
    [1.016,.16,.66,0xab8057],[1,.66,.829,0xb2a567]]){
    const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(12+(x-12)*scale,18-(z+18)*scale)))
    part(g,new T.ExtrudeGeometry(shape,{bevelEnabled:false,depth:top-bottom}),hue,0,bottom,0).rotation.x=-Math.PI/2
  }
  // Small groves break up the outline at the water's edge.
  for(let i=0;i<4;i++){
    const [x,z]=outline[i], [u,v]=outline[i+1]
    const n=Math.round(Math.hypot(u-x,v-z)*1.65)
    for(let k=0;k<n;k++){
      const r=(k+rand())/n,xx=x+(u-x)*r,zz=z+(v-z)*r,h=.32+rand()*.75
      stone(g,i%2?0x41705b:0x576f43,xx,.88,zz,.65,.29,.57)
      tube(g,0x614c38,xx,1.02+h/2,zz,.071,.089,h,5)
      stone(g,[0x669451,0x94a644,0x548359][k%3],xx,1.12+h,zz,h*.68,h*.63,h*.71)
    }
  }
  return bake(g,'Northern bank and garden belt')
}

const x1=5.5,x2=31.17,z1=-28.5,z2=-15.1
function groves(){
  const rand=rng(2016)
  return Array.from({length:6},(_,n)=>{
    const g=new T.Group()
    for(let i=0;i<22;i++){
      const x=rand()*40-9.1,z=rand()*18.3-35.2
      if(Math.abs(x-x1)<2||Math.abs(x-x2)<2||Math.abs(z-z1)<2||Math.abs(z-z2)<2)continue
      const h=.4+rand()*1.75
      stone(g,0x8d9f50,x,.87,z,1.36,.145,1.07)
      tube(g,0x715339,x,.91+h*.37,z,.074,.14,h*.79,5)
      stone(g,[0x5f8742,0x97b54f,0x497b44][i%3],x,.91+h*.79,z,.983,h*.39,.964)
      stone(g,0x84a24a,x+.43,.97+h*.957,z+.18,.68,h*.301,.705)
    }
    return bake(g,'Garden plots '+n)
  })
}
function avenue(){
  const g=new T.Group(),lit=new T.Group()
  const asphalt=0x374754
  function stretch(x:number,z:number,length:number,yaw:number,height:number){
    const strip=group(g,x,height,z,yaw)
    block(strip,asphalt,0,-.067,0,length,.134,1.9)
    for(let d=1;d<length-.7;d+=.92){
      const u=d-length*.5
      const xx=x+u*Math.cos(yaw),zz=z-u*Math.sin(yaw)
      if(!yaw?[x1,x2].some(p=>Math.abs(xx-p)<1.2):[z1,z2].some(p=>Math.abs(zz-p)<1.2))continue
      block(strip,0xeeb65f,u,.01,0,.476,.015,.049)
      for(const sign of [-1,1]){
        block(strip,0xf4e6be,u,.009,sign*.836,.932,.012,.038)
        if(Math.floor(d*1.09)%4!==0)continue
        const light=group(strip,u,0,sign*.915)
        tube(light,0x465460,0,.636,0,.022,.042,1.27,5)
        block(light,0x4f5960,0,1.26,-sign*.19,.076,.049,.43)
        block(group(lit,xx,height,zz,yaw),0xffcd73,0,1.222,sign*.583,.086,.068,.176)
      }
    }
  }
  stretch(10.8,z1,42,0,.956)
  stretch((x1+x2)/2,z2,x2-x1,0,.955)
  stretch(x1,-24.8,21.2,Math.PI/2,.962)
  stretch(x2,-13.9,40.9,Math.PI/2,.97)
  return [bake(g,'North loop and viaduct approach'),bake(lit,'Boulevard lighting',true)]
}

function saloon(index:number){
  const g=new T.Group(),lamps=new T.Group()
  const paint=[0xf6e8d8,0x247d9a,0xe16640,0xb2d6df,0x2a414b][index%5]
  block(g,paint,0,.16,0,.93,.18,.404)
  block(g,0x253947,-.05,.298,0,.545,.142,.36)
  block(g,paint,-.056,.38,0,.493,.04,.37)
  for(const s of [-1,1]){
    for(const x of [-.28,.28])tube(g,0x232833,x,.093,s*.197,.087,.087,.063,7).rotation.x=Math.PI/2
    block(lamps,0xffe09b,.47,.18,s*.124,.02,.06,.096)
    block(lamps,0xf34227,-.47,.18,s*.124,.02,.065,.106)
  }
  const body=bake(g,'Electric car')
  const lights=bake(lamps,'Headlights',true)
  body.add(lights)
  return {body,lights}
}

export function boulevard(scene:T.Scene){
  const garden=bank(),[roads,lamps]=avenue(),plots=groves()
  const cars=Array.from({length:16},(_,i)=>saloon(i))
  const traffic=new T.Group()
  traffic.add(...cars.map(c=>c.body))
  scene.add(garden,roads,lamps,traffic,...plots)
  // Follow two concentric, rounded loops in opposite directions.
  const routes=[-.414,.414].map(lane=>{
    const a=x1-lane,b=x2+lane,c=z1-lane,d=z2+lane,r=1.09+lane
    const path=new T.Path()
    path.moveTo(a+r,c)
    path.lineTo(b-r,c);path.absarc(b-r,c+r,r,-Math.PI*.5,0,false)
    path.lineTo(b,d-r);path.absarc(b-r,d-r,r,0,Math.PI*.5,false)
    path.lineTo(a+r,d);path.absarc(a+r,d-r,r,Math.PI*.5,Math.PI,false)
    path.lineTo(a,c+r);path.absarc(a+r,c+r,r,Math.PI,Math.PI*1.5,false)
    return {path,length:path.getLength()}
  })
  function update(year:number,light:Light){
    garden.visible=year>=2016
    plots.forEach((plot,i)=>plot.visible=garden.visible&&year<2020+4*i)
    roads.visible=traffic.visible=year>=2018
    lamps.visible=roads.visible&&light!=='day'
    cars.forEach(({body,lights},i)=>{
      body.visible=year>=2018+i*2
      lights.visible=lamps.visible
    })
  }
  function animate(t:number){
    if(!traffic.visible)return
    cars.forEach(({body},i)=>{
      if(!body.visible)return
      const {path,length}=routes[i%2],sign=i%2?1:-1
      const u=T.MathUtils.euclideanModulo((i+.54)/cars.length+sign*t*(i%2?2.8:2.45)/length,1)
      const p=path.getPoint(u),v=path.getTangent(u)
      body.position.set(p.x,.971,p.y)
      body.rotation.y=-Math.atan2(v.y*sign,v.x*sign)
    })
  }
  return {update,animate}
}
