import * as T from 'three'
import { bake, block, group, rod, stone, tag, TAU, tube } from './shapes.ts'

type Light='day'|'dusk'|'night'
type Point=[number,number,number]
type Glaze=[number,number,number]
type Profile=(i:number,y:number)=>Point
const ground=.84
const ivory=0xffeec8,limestone=0xdbc18c,brass=0xc78a45,copper=0x935433,silver=0xd5eef4
const gold:Glaze=[0xffce79,0xffe3a6,0xffc662]
const ice:Glaze=[0xc1f2ff,0xf7f9ed,0x85f5ff]
const frame:Glaze=[0x184556,0x313948,0x08162d]
const mix=(a:Point,b:Point,t:number):Point=>[
  a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t
]
function radial(r:number,y:number,a:number):Point{
  return [r*Math.sin(a),y,r*Math.cos(a)]
}
function circle(n:number,r:number):Profile{
  return (i,y)=>radial(r,y,i*TAU/n)
}

// Windows are shallow inset quads. Bake the sky, the reflected horizon and
// occupied offices into three palettes, so both renderers can share the mesh.
class CurtainWall {
  positions:number[]=[]
  colors:[number[],number[],number[]]=[[],[],[]]
  swatches=new Map<number,T.Color>()
  quad(a:Point,b:Point,c:Point,d:Point,swatch:Glaze){
    this.positions.push(...a,...b,...d,...b,...c,...d)
    for(let i=0;i<3;i++){
      const value=swatch[i]
      let color=this.swatches.get(value)
      if(!color)this.swatches.set(value,color=new T.Color(value))
      for(let j=0;j<6;j++)this.colors[i].push(color.r,color.g,color.b)
    }
  }
  band(profile:Profile,n:number,y:number,height:number,swatch:Glaze){
    for(let i=0;i<n;i++){
      this.quad(profile(i,y),profile(i+1,y),profile(i+1,y+height),profile(i,y+height),swatch)
    }
  }
  finish(name:string){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    const [day,dusk,night]=this.colors.map(c=>new Float32Array(c))
    const palettes={day,dusk,night}
    const color=new T.Float32BufferAttribute(day,3)
    geo.setAttribute('color',color)
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    mesh.name=name+' · glass'
    return {mesh,light:(light:Light)=>{
      color.array.set(palettes[light])
      color.needsUpdate=true
    }}
  }
}

const blue=[0x103548,0x13455b,0x1e627e,0x2a819a,0x45a0b2,0x6ebac8,0xa1d4de,0xe6f9ff]
const aqua=[0x10333e,0x165361,0x197678,0x208d91,0x45aaa6,0x74cbbd,0xbce6d2,0xffefc7]
const sky=[0x18334a,0x26516e,0x356d8f,0x5589af,0x679dc1,0x8ebad1,0xc2dae7,0xf7feff]
const sunset=[0x193345,0x364963,0x4b6373,0x657f8b,0xc58b77,0xf3a675,0xffcd90,0xffeab9]
const night=[0x091b31,0x102945,0x153d5c,0x255575,0x2b6789,0x3886a1,0x599db3,0x7bcddc]
const lit=[0xffad56,0xffcb70,0xffecaf,0xffdd91,0x8ac9e2,0xc6fcff]

function curtain(wall:CurtainWall,profile:Profile,n:number,start:number,end:number,rows:number,cols:number,tint:number[]){
  const step=(end-start)/rows
  for(let row=0;row<rows;row++){
    const y=start+step*row
    for(let i=0;i<n;i++){
      const a=profile(i,y),b=profile(i+1,y),c=profile(i+1,y+step),d=profile(i,y+step)
      const inset=(p:Point):Point=>[p[0]*.983,p[1],p[2]*.983]
      wall.quad(inset(a),inset(b),inset(c),inset(d),frame)
      const angle=Math.atan2(a[0]+b[0],a[2]+b[2])
      const mirror=2.65+1.84*Math.cos(angle*3+.62)+.74*Math.sin(angle*7)
      const lower=mix(a,d,.098),upper=mix(a,d,.951),low=mix(b,c,.098),high=mix(b,c,.951)
      for(let j=0;j<cols;j++){
        // Long vertical sky reflections broken by a diagonal band of light.
        const k=i*cols+j
        const gleam=Math.cos(y*1.073+k*.39)
        const shade=Math.min(7,Math.max(0,Math.floor(mirror+y*.092+.579*gleam+(gleam>.883?1:0))))
        const office=Math.floor(y*2.3)+1
        const lot=((k+1)*127+office*59+(k%9)*(office%7)*41+(office%3)*17)%103
        const lamp=lit[(lot+office)%lit.length]
        const colors:Glaze=[tint[shade],lot<12?lamp:sunset[shade],lot<37?lamp:night[Math.round(shade*.75)]]
        const left=(j+.035)/cols,right=(j+.965)/cols
        wall.quad(mix(lower,low,left),mix(lower,low,right),mix(upper,high,right),mix(upper,high,left),colors)
      }
    }
  }
}

function plaza(g:T.Group,wall:CurtainWall,r:number,n:number){
  tube(g,limestone,0,.051,0,r,r,.102,n)
  tube(g,ivory,0,.135,0,r*.935,r*.96,.07,n)
  curtain(wall,circle(n,r*.765),n,.17,1.12,1,3,blue)
  for(let i=0;i<n;i++){
    const col=group(g,0,0,0,i*TAU/n)
    if(i!==0)block(col,i%2?ivory:brass,0,.615,r*.81,.074,.91,.093).rotation.x=.116
  }
  // Recessed bronze doors between two small landscaped planters.
  const edge=r*.772
  for(const s of [-1,1]){
    block(g,0x114457,s*.116,.46,edge,.219,.59,.036)
    block(g,ivory,s*.252,.46,edge,.042,.591,.083)
    block(g,brass,s*.036,.42,edge+.026,.024,.198,.018)
    tube(g,brass,s*.416,.247,edge-.067,.106,.074,.149)
    stone(g,0x619436,s*.416,.376,edge-.067,.116,.135,.096)
  }
  block(g,brass,0,.793,edge+.082,.694,.068,.295)
  wall.quad([-.254,.701,edge+.029],[.254,.701,edge+.029],[.254,.752,edge+.029],[-.254,.752,edge+.029],gold)
  tube(g,brass,0,1.064,0,r*.945,r*.896,.119,n)
  wall.band(circle(n,r*.947),n,1.086,.038,gold)
}

function needle(g:T.Group,wall:CurtainWall){
  plaza(g,wall,3.11,12)
  // A stepped twelve-sided shaft. Each terrace has a recessed lantern
  // below the next setback, with alternating deep and shallow fins.
  const tiers=[
    [1.12,6.76,2.668,2.406,12,4],
    [6.76,12.12,2.178,1.993,11,3],
    [12.12,16.77,1.746,1.619,10,3],
    [16.77,20.58,1.403,1.321,8,2],
    [20.58,23.75,1.087,.979,7,2]
  ]
  for(const [from,to,lower,upper,stories,panes] of tiers){
    const h=to-from
    const profile:Profile=(i,y)=>radial(lower+(upper-lower)*(y-from)/h,y,i*TAU/12)
    curtain(wall,profile,12,from,to-.17,stories,panes,blue)
    tube(g,0x254452,0,(to+from)/2,0,upper-.067,lower-.067,h,12)
    tube(g,brass,0,to-.129,0,upper+.098,upper+.078,.116,12)
    tube(g,ivory,0,to-.039,0,upper+.116,upper+.116,.077,12)
    wall.band(circle(12,upper+.104),12,to-.172,.084,gold)
    for(let i=0;i<12;i++){
      const fin=group(g,0,0,0,i*TAU/12)
      const wide=i%3===0
      const r=(lower+upper)/2,angle=Math.atan2(upper-lower,h)
      const blade=block(fin,wide?ivory:silver,0,(from+to)/2,r+.036,wide?.155:.067,h,wide?.198:.114)
      blade.rotation.x=angle
      if(wide){
        const strip=(y:number,r:number,side:number):Point=>radial(r+.141,y,i*TAU/12+side*.037/r)
        wall.quad(strip(from+.153,lower,-1),strip(from+.153,lower,1),
          strip(to-.215,upper,1),strip(to-.215,upper,-1),[0xfff2d2,0xffeac0,0xe7bd7f])
        for(const s of [-1,1]){
          block(fin,brass,s*.115,(from+to)/2,r+.049,.059,h,.118).rotation.x=angle
          rod(g,brass,radial(upper+.107,to-.209,i*TAU/12+s*.212),
            radial(upper+.167,to-1.072,i*TAU/12+s*.045),.037)
        }
        block(fin,brass,0,to+.123,upper+.018,.129,.366,.164).rotation.x=-.495
      }
    }
  }
  // A jewelled lattice around a second, recessed glass crown.
  tube(g,copper,0,24.23,0,.71,.772,1.16,12)
  wall.band(circle(12,.779),12,23.75,1.03,gold)
  tube(g,ivory,0,24.831,0,.894,.924,.104,12)
  tube(g,0x2d6876,0,25.67,0,.177,.641,1.72,12)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    const knee=radial(.954,24.99,a)
    rod(g,ivory,radial(1.023,23.673,a),knee,.066)
    rod(g,i%2?ivory:brass,knee,radial(.096,26.862,a),.066)
    for(const s of [-1,1]){
      const mid=radial(1.006,24.356,a+s*TAU/24)
      rod(g,brass,radial(1.027,23.778,a),mid,.037)
      rod(g,brass,mid,radial(.964,24.97,a),.037)
    }
    if(i%2===0){
      const p=radial(.685,24.91,a)
      wall.quad(radial(.916,24.913,a-.173),radial(.916,24.913,a+.173),
        radial(.211,26.311,a+.173),radial(.211,26.311,a-.173),ice)
      stone(g,ivory,p[0],p[1],p[2],.093,.177,.093)
    }
  }
  tube(g,brass,0,27.312,0,.036,.134,2.442,10)
  for(const y of [26.62,26.988,27.802])wall.band(circle(8,y===26.62?.234:.118),8,y,.124,gold)
}

function helix(g:T.Group,wall:CurtainWall){
  const bottom=1.12,top=19.23,count=18,floors=39
  plaza(g,wall,2.219,count)
  // A rounded trefoil plan turns through 188° as it rises. Each structural
  // rib follows the same profile as the window edge at every floor plate.
  function point(i:number,y:number,offset=0){
    const t=(y-bottom)/(top-bottom)
    const a=i*TAU/count
    const r=1.737+.203*Math.cos(3*a)-.289*Math.sin(Math.PI*t)
    return radial(r+offset,y,a-1.341+3.28*t)
  }
  curtain(wall,point,count,bottom,top,floors,2,sky)
  tube(g,0x284f67,0,(bottom+top)/2,0,1.104,1.104,top-bottom,count)
  for(let i=0;i<count;i+=3){
    for(let j=0;j<floors;j++){
      const y=bottom+(top-bottom)*j/floors,h=(top-bottom)/floors
      const r=i%6===0?.128:.092
      const a=point(i,y,.062),b=point(i,y+h,.062)
      rod(g,silver,a,b,r)
      const offset=i%6===0?.189:.162
      wall.quad(point(i-.093,y,offset),point(i+.093,y,offset),
        point(i+.093,y+h,offset),point(i-.093,y+h,offset),ice)
    }
  }
  for(let i=0;i<count;i++){
    const u=point(i,top),v=point(i+1,top)
    const h=(k:number)=>top+.53+.37*Math.cos(k*TAU/count)
    const a=point(i,h(i),.034),b=point(i+1,h(i+1),.034)
    wall.quad(u,v,b,a,i%3===0?ice:[0x6ea2bb,0x985e63,0x184573])
    rod(g,silver,a,b,.074)
    rod(g,silver,u,a,.046)
    rod(g,brass,u,v,.069)
  }
  tube(g,silver,0,top,0,1.55,1.55,.126,count)
  tube(g,0x193748,0,top+.155,0,1.13,1.17,.184,count)
  wall.band(circle(count,1.158),count,top+.201,.069,ice)
}

function garden(g:T.Group,y:number,r:number){
  tube(g,0x50824a,0,y,0,r,r,.086,16)
  for(let i=0;i<11;i++){
    const a=i*TAU/11
    const [x,,z]=radial(r*.862,0,a)
    stone(g,i%3?0x8bac39:0x538235,x,y+.138,z,.23,.177,.22)
    if(i%2)continue
    const h=.351+.116*(i%3)
    tube(g,copper,x,y+h/2,z,.031,.046,h,5)
    stone(g,i%3?0x447e45:0x8bab3d,x,y+h,z,.243,.21,.239)
    stone(g,i%3?0x84ae42:0xaec956,x-.092,y+h+.113,z+.044,.195,.154,.164)
  }
}

function terrace(g:T.Group,wall:CurtainWall,tall:boolean){
  const height=tall?15.28:12.55
  const rows=tall?30:24
  const n=12,main=1.318
  plaza(g,wall,1.683,n)
  const body=circle(n,main)
  curtain(wall,body,n,1.121,height,rows,2,tall?aqua:blue)
  tube(g,0x233c4b,0,(height+1.12)/2,0,1.244,1.244,height-1.12,n)
  const step=(height-1.121)/rows
  for(let j=2;j<=rows;j+=2){
    const y=1.121+j*step
    const gardenFloor=j%6===0
    const r=gardenFloor?1.573:1.401
    tube(g,gardenFloor?ivory:silver,0,y-.041,0,r,r-.038,gardenFloor?.129:.067,n)
    if(gardenFloor){
      wall.band(circle(n,r+.003),n,y-.091,.042,gold)
      if(j===rows)continue
      for(let i=0;i<10;i++){
        const [x,,z]=radial(1.396,y,i*TAU/10+j)
        stone(g,i%2?0x89a83b:0x437841,x,y+.094,z,.174,.125,.181)
      }
    }
  }
  for(const i of [1,5,7,11]){
    const col=group(g,0,0,0,i*TAU/n)
    block(col,ivory,0,(height+1.11)/2,1.379,.159,height-1.05,.159)
    block(col,brass,0,(height+1.11)/2,1.465,.06,height-1.047,.037)
  }
  garden(g,height+.053,1.282)
  tube(g,0x1f5f61,0,height+.214,0,.652,.703,.356,n)
  tube(g,ivory,0,height+.442,0,.758,.711,.109,n)
  wall.band(circle(n,.718),n,height+.342,.059,gold)
  // Tilted photovoltaic canopy above the roof garden.
  const canopy=group(g,0,height+.578,0,tall?.26:-.26)
  canopy.rotation.x=.196
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    block(canopy,j%2?0x194562:0x23536c,(j-1.5)*.27,0,(i-1)*.32,.256,.045,.302)
  }
}

function bridge(g:T.Group,wall:CurtainWall){
  const y=9.35,length=2.32
  block(g,ivory,0,y,0,length,.102,1.069)
  block(g,limestone,0,y+.59,0,length,.089,1.063)
  block(g,0x809649,0,y+.652,0,length,.043,.961)
  for(const s of [-1,1]){
    const z=s*.498
    wall.quad([-1.16,y,z],[1.16,y,z],[1.16,y+.571,z],[-1.16,y+.571,z],[0x4d9ca3,0xffc371,0xffcd74])
    for(let i=0;i<8;i++){
      const x=(i-4)*.29
      rod(g,i%2?ivory:brass,[x,y+(i%2)*.59,z*1.035],[x+.29,y+((i+1)%2)*.59,z*1.035],.036)
      const h=y+.045
      const p=(u:number):Point=>[u,h-.446*u*u,z]
      rod(g,brass,p(x),p(x+.29),.051)
      stone(g,i%3?0x508036:0x94ae41,x+.145,y+.714,z*.807,.154,.125,.105)
    }
  }
}

export function crowns(scene:T.Scene){
  const layers:{root:T.Group;light:(light:Light)=>void;start:number;end:number;from:number;to:number}[]=[]
  function build(name:string,x:number,z:number,start:number,end:number,draw:(g:T.Group,w:CurtainWall)=>void){
    const root=new T.Group(),solids=new T.Group(),wall=new CurtainWall()
    root.name=name
    root.position.set(x,ground,z)
    root.visible=false
    draw(solids,wall)
    const structure=bake(solids,name+' · structure')
    const {mesh,light}=wall.finish(name)
    for(const part of [structure,mesh]){
      tag(part,'solar',0,1,2050)
      root.add(part)
    }
    layers.push({root,light,start,end,from:0,to:0})
    scene.add(root)
    return root
  }
  build('Garden west',-1,-21,2019,2031,(g,w)=>terrace(g,w,false))
  build('Garden east',3,-21,2025,2036,(g,w)=>terrace(g,w,true))
  build('Sky garden walk',1,-21,2035,2036,bridge)
  build('Silver helix',18.5,-21.5,2027,2044,helix)
  const spire=build('Lakeside spire',9,-24.5,2030,2048,needle)
  const bulb=new T.Group()
  stone(bulb,0xffbd67,0,0,0,.087,.1293,.087)
  const beacon=bake(bulb,'Crown beacon',true)
  beacon.position.y=28.55
  tag(beacon,'solar',0,1,2050)
  spire.add(beacon)
  let previous:Light='day',lastYear=0,time=0,begin=0
  function update(year:number,light:Light,playing=false){
    const grow=playing&&year===lastYear+1
    begin=time
    lastYear=year
    for(const layer of layers){
      const {root,start,end}=layer
      if(light!==previous)layer.light(light)
      const progress=T.MathUtils.clamp((year-start)/(end-start),0,1)
      root.visible=progress>0
      layer.from=grow?layer.to:progress
      layer.to=progress
    }
    previous=light
    animate(time)
  }
  function animate(t:number){
    time=t
    const blend=t<begin?1:T.MathUtils.smoothstep(t-begin,0,.36)
    for(const layer of layers){
      if(!layer.root.visible)continue
      const progress=Math.max(.001,T.MathUtils.lerp(layer.from,layer.to,blend))
      const width=.65+.35*Math.min(1,progress*2.82)
      layer.root.scale.set(width,Math.pow(progress,.8),width)
      if(blend===1)layer.from=layer.to
    }
    if(!spire.visible)return
    const pulse=previous==='day'?0:Math.pow(.5+.5*Math.cos(t*3.5),6)
    beacon.scale.set(1+pulse*.85,1,1+pulse*.85)
    beacon.material.color.setScalar(.68+1.47*pulse)
  }
  return {update,animate}
}
