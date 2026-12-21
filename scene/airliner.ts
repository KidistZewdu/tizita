import * as T from 'three'
import { bake,block,part,stone,tube,TAU } from './shapes.ts'

type Point=[number,number,number]
type Light='day'|'dusk'|'night'
const pearl=0xfff9e9,alloy=0xc5d6d8,teal=0x145667,ink=0x142f43
const green=0x059252,gold=0xffc21f,red=0xe03928

// The nose points along +X. A 7.5 unit body beside the town's 0.87 unit
// storeys gives a regional twinjet with a little over thirty metres of span.
function airframe(){
  const body=new T.Group(),cabin=new T.Group(),lamps=new T.Group()
  function face(color:number,a:Point,b:Point,c:Point,d:Point){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3))
    g.setIndex([0,1,2,0,2,3])
    part(body,g,color,0,0,0)
  }
  // Elliptical frames at the tail cone, cabin and flight deck.
  const frames=[
    [-3.79,.168,.037],[-3.57,.153,.117],[-2.82,.094,.272],
    [-2.16,.025,.38],[-1.82,0,.405],[2.16,0,.405],
    [2.65,-.007,.394],[2.97,-.038,.348],[3.24,-.073,.277],
    [3.49,-.091,.197],[3.66,-.095,.104],[3.73,-.098,.018]
  ]
  function skin(i:number,j:number):Point{
    const [x,y,r]=frames[i],a=j*TAU/16
    return [x,y+r*Math.sin(a),.957*r*Math.cos(a)]
  }
  for(let i=0;i<frames.length-1;i++)for(let j=0;j<16;j++){
    const c=j===9||j===14?gold:j>=10&&j<=13?teal:pearl
    face(c,skin(i,j),skin(i,j+1),skin(i+1,j+1),skin(i+1,j))
  }
  for(const [x,y,r] of [frames[0],frames[frames.length-1]]){
    tube(body,pearl,x,y,0,r,r,.006,16).rotation.z=Math.PI/2
  }
  // A swept fin with three diagonal bands and a narrow trailing edge.
  const fin=[
    [-3.42,-2.09,.263],[-3.48,-2.41,.582],
    [-3.56,-2.77,.931],[-3.66,-3.195,1.394]
  ]
  for(const side of [-1,1]){
    const p=(i:number,edge:number):Point=>[fin[i][edge],fin[i][2],side*(.058-.014*i)]
    for(let i=0;i<3;i++){
      const tone=[red,gold,green][i]
      face(tone,p(i,0),p(i,1),p(i+1,1),p(i+1,0))
      const a=p(i,1),b=p(i+1,1)
      face(tone,a,b,[b[0],b[1],0],[a[0],a[1],0])
      const c=p(i,0),d=p(i+1,0)
      face(tone,c,d,[d[0],d[1],0],[c[0],c[1],0])
    }
    // Each lifting surface has a thin leading edge and a shallow dihedral.
    function wing(a:Point,b:Point,c:Point,d:Point,h:number,color:number){
      const edge=(v:Point,top:boolean):Point=>[v[0],v[1]-(top?0:h),v[2]*side]
      const upper=[a,b,c,d].map(v=>edge(v,true))
      const lower=[a,b,c,d].map(v=>edge(v,false))
      face(color,upper[0],upper[1],upper[2],upper[3])
      face(alloy,lower[0],lower[1],lower[2],lower[3])
      for(let j=0;j<4;j++){
        const k=(j+1)%4
        face(j===2?teal:alloy,upper[j],lower[j],lower[k],upper[k])
      }
    }
    wing([.66,-.151,.23],[-.77,.175,3.64],[-1.17,.175,3.64],[-1.11,-.151,.23],.082,alloy)
    wing([-.77,.175,3.64],[-.94,.495,3.8],[-1.14,.495,3.8],[-1.17,.175,3.64],.041,green)
    wing([-2.42,.158,.04],[-3.28,.29,1.37],[-3.57,.29,1.37],[-3.4,.158,.04],.055,pearl)
    // Pylon, intake lip, fan recess, hot section and exhaust nozzle.
    const z=side*1.24
    block(body,alloy,.075,-.197,z,.6,.32,.09)
    function nacelle(x:number,length:number,front:number,rear:number,color:number){
      tube(body,color,x,-.422,z,front,rear,length,12).rotation.z=-Math.PI/2
    }
    nacelle(.315,.73,.229,.19,pearl)
    nacelle(.688,.073,.228,.232,alloy)
    nacelle(.728,.013,.182,.182,ink)
    nacelle(.744,.071,.022,.047,alloy)
    nacelle(-.159,.24,.137,.104,teal)
    nacelle(-.281,.05,.094,.085,ink)
    // Wrap the cockpit glazing across the narrowing nose.
    const at=(x:number,y:number,z:number):Point=>[x,y,z*side]
    face(ink,at(2.69,.063,.385),at(2.965,.061,.329),at(2.92,.211,.257),at(2.702,.22,.307))
    const sill=at(3.251,.063,.255),brow=at(3.176,.208,.16)
    const low=at(3.42,.109,.155),high=at(3.23,.22,.099)
    face(ink,at(3,.061,.336),sill,brow,at(2.948,.211,.259))
    face(ink,sill,low,high,brow)
    face(ink,low,at(3.489,.121,.019),at(3.245,.222,.017),high)
    for(let i=0;i<17;i++)block(cabin,0xffffff,-1.66+i*.225,.054,side*.388,.119,.123,.013)
    for(const x of [-1.98,2.27]){
      block(body,alloy,x,.009,side*.387,.227,.453,.013)
      block(body,pearl,x,.009,side*.396,.193,.421,.012)
      block(cabin,0xffffff,x,.074,side*.406,.084,.093,.014)
    }
    stone(lamps,side>0?0x3affaa:0xff3e2e,-.99,.492,3.79*side,.058,.057,.06)
    stone(lamps,0xfff4ca,.48,-.168,.68*side,.113,.08,.086)
  }
  const hull=bake(body,'Regional jet'),glass=bake(cabin,'Cabin windows',true)
  const lights=bake(lamps,'Wingtip and landing lights',true)
  const aircraft=new T.Group()
  aircraft.name='Regional flight'
  aircraft.add(hull,glass,lights)
  for(const mesh of [hull,glass,lights]){
    mesh.castShadow=mesh.receiveShadow=false
    mesh.material.fog=false
    mesh.userData.ignorePick=true
  }
  return {aircraft,glass,lights}
}

export function airliner(scene:T.Scene){
  const {aircraft,glass,lights}=airframe()
  scene.add(aircraft)
  let daylight=true
  function update(year:number,light:Light){
    aircraft.visible=year>=2045
    daylight=light==='day'
    glass.material.color.setHex(daylight?ink:light==='dusk'?0xffb34e:0xffecbb)
  }
  function animate(t:number){
    // Cross beyond the northern edge of the city. Reset well outside the
    // view, with identical positions at equal timestamps in a split view.
    const x=T.MathUtils.euclideanModulo(t*3.46+77,205)-111
    const z=-57+.098*x+1.35*Math.sin(.04*x)
    // A shallow descent keeps the silhouette clear of the spire even
    // where the route crosses it in the final camera's line of sight.
    const y=35.08-.046*x
    aircraft.position.set(x,y,z)
    aircraft.rotation.set(-.14+.057*Math.sin(.09*x),-Math.atan(.098+.054*Math.cos(.04*x)),-.023,'YZX')
    const flash=Math.pow(.5+.5*Math.cos(t*5.8),22)
    lights.material.color.setScalar((daylight?.94:1.38)+flash*.93)
  }
  update(2016,'day')
  animate(0)
  return {update,animate}
}
