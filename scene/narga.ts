import * as T from 'three'
import { block, group, part, stone, TAU, tube, tag } from './shapes.ts'

const ashlar=0xc18b62, sandstone=0xe0b381, lime=0xf4d8aa, basalt=0x795448
const cedar=0x79372a, shadow=0x243032, cinnabar=0xa73f25, brass=0xdd8224, gold=0xffbb39
const {sin,cos}=Math

// The spring line is local y=0. The cutout continues through the wall so
// light can pass beneath each vault as the camera moves around the island.
function arch(width:number,radius:number,height:number,depth:number){
  const shape=new T.Shape()
  shape.moveTo(-width/2,0)
  for(let i=0;i<=8;i++){
    const a=i*Math.PI/8
    shape.lineTo(-radius*cos(a),radius*sin(a))
  }
  shape.lineTo(width/2,0)
  shape.lineTo(width/2,height)
  shape.lineTo(-width/2,height)
  shape.closePath()
  return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}).translate(0,0,-depth/2)
}

function sanctuary(root:T.Group){
  const bays=16, step=TAU/bays, half=step/2
  const radius=2.18, chord=2*radius*sin(half), face=radius*cos(half)
  const span=arch(chord+.05,.33,.49,.21)
  function ring(paint:number,y:number,h:number,r:number){
    tube(root,paint,0,y+h/2,0,r,r,h,bays).rotation.y=half
  }
  ring(basalt,0,.16,2.48)
  ring(ashlar,.16,.15,2.42)
  ring(sandstone,.31,.08,2.4)
  ring(0xb97852,.39,.03,2.13)
  ring(0x693328,.42,1.53,1.56)
  for(let i=0;i<4;i++){
    const stair=group(root,0,0,0,i*TAU/4)
    for(let j=0;j<4;j++){
      const h=(j+1)*.1
      block(stair,j%2?lime:sandstone,0,h/2,2.98-j*.19,1-j*.055,h,.21)
    }
  }
  for(let i=0;i<bays;i++){
    const bay=group(root,0,0,0,i*step)
    const door=i%4===0, bottom=door ? .42 : .73
    // Recessed timber doors and shuttered openings behind the stone portico.
    block(bay,ashlar,0,1.07,1.54,.53,1.3,.05)
    block(bay,shadow,0,(bottom+1.58)/2,1.57,.45,1.58-bottom,.04)
    block(bay,door?cinnabar:0x365960,0,(bottom+1.52)/2,1.59,.37,1.52-bottom,.03)
    block(bay,sandstone,0,1.22,1.62,.39,.039,.035)
    block(bay,brass,0,(bottom+1.51)/2,1.62,.036,1.51-bottom,.032)
    if(door){
      block(bay,gold,0,.89,1.62,.37,.053,.04)
      block(bay,cedar,0,1.66,1.61,.58,.096,.12)
      for(const y of [.645,1.052,1.371]){
        block(bay,brass,0,y,1.64,.126,.126,.029).rotation.z=Math.PI/4
        block(bay,gold,0,y,1.66,.062,.062,.028).rotation.z=Math.PI/4
      }
    }
    const pier=group(bay,0,0,0,half)
    block(pier,ashlar,0,.52,radius,.28,.26,.29)
    block(pier,lime,0,.64,radius,.255,.074,.275)
    block(pier,sandstone,0,1.02,radius,.196,.71,.217)
    block(pier,0xd6a574,0,.856,radius,.202,.151,.224)
    block(pier,0xecc38f,0,1.167,radius,.205,.155,.229)
    block(pier,ashlar,0,1.354,radius,.24,.085,.25)
    block(pier,lime,0,1.415,radius,.275,.086,.29)
    part(bay,span,lime,0,1.455,face)
    block(bay,ashlar,0,1.86,face+.11,.108,.147,.04)
    for(const side of [-1,1]){
      block(bay,sandstone,side*.222,1.767,face+.11,.119,.114,.039).rotation.z=-side*.63
    }
    block(pier,cedar,0,1.911,2.38,.095,.078,.39)
    block(bay,cedar,0,1.911,2.38,.095,.078,.39)
  }
  ring(cedar,1.945,.095,2.35)
  tube(root,cinnabar,0,2.07,0,2.635,2.35,.071,32)
  tube(root,brass,0,2.135,0,2.65,2.65,.061,32)
}

function roof(root:T.Group){
  // Folded standing seams on a shallow skirt and steeper upper cone.
  const sheets=[0x8eb0be,0x9dbcc9,0x91b1bb,0x86a6b7,0xa2bdc5]
  const count=32, step=TAU/count
  function slope(r0:number,r1:number,y0:number,y1:number){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute([
      0,y0,r0,r0*sin(step),y0,r0*cos(step),r1*sin(step),y1,r1*cos(step),0,y1,r1
    ],3))
    geometry.setIndex([0,1,2,0,2,3])
    geometry.computeVertexNormals()
    const length=Math.hypot(r0-r1,y1-y0)
    for(let i=0;i<count;i++){
      const sheet=group(root,0,0,0,i*step)
      part(sheet,geometry,sheets[i%sheets.length],0,0,0)
      block(sheet,0x587984,0,(y0+y1)/2,(r0+r1)/2,.025,.034,length)
        .rotation.x=Math.atan2(y1-y0,r0-r1)
    }
  }
  slope(2.66,1.94,2.165,2.566)
  tube(root,0x567382,0,2.584,0,1.96,1.96,.054,count)
  slope(1.96,.155,2.611,4.145)
  tube(root,brass,0,4.16,0,.16,.245,.128,12)
  tube(root,gold,0,4.28,0,.073,.136,.144,12)
  stone(root,gold,0,4.365,0,.139,.16,.139,true)

  // Pierced, flaring arms with a lozenge at the crossing.
  const cross=group(root,0,5.05,0,-.12)
  block(cross,brass,0,-.413,0,.071,.528,.083)
  for(let i=0;i<4;i++){
    const arm=group(cross,0,0,0)
    arm.rotation.z=i*TAU/4
    block(arm,gold,0,.235,0,.077,.485,.085)
    block(arm,gold,0,.422,0,.28,.068,.081)
    for(const side of [-1,1]){
      block(arm,gold,side*.113,.215,0,.044,.282,.054).rotation.z=side*.68
      block(arm,gold,side*.125,.454,0,.06,.111,.069)
    }
    block(arm,gold,0,.492,0,.097,.097,.087).rotation.z=Math.PI/4
  }
  block(cross,brass,0,0,0,.173,.173,.104).rotation.z=Math.PI/4
  block(cross,cinnabar,0,0,0,.098,.098,.125).rotation.z=Math.PI/4
}

function tower(root:T.Group){
  const keep=group(root,-3.28,0,1.8,.26)
  tag(keep,'tower')
  block(keep,basalt,0,.125,0,1.44,.25,1.44)
  block(keep,ashlar,0,.81,0,1.28,1.22,1.28)
  block(keep,basalt,0,1.433,0,1.365,.098,1.365)
  block(keep,sandstone,0,1.512,0,1.4,.081,1.4)
  block(keep,cedar,0,2.482,0,1.39,.087,1.39)
  block(keep,sandstone,0,2.555,0,1.44,.09,1.44)
  const upper=arch(.575,.201,.303,.152)
  const lower=arch(.684,.242,.34,.076)
  for(let i=0;i<4;i++){
    const face=group(keep,0,0,0,i*TAU/4)
    // Arched recess below an open, double-arched upper gallery.
    block(face,shadow,0,.698,.645,.49,.897,.021)
    block(face,cedar,0,.63,.666,.411,.769,.035)
    block(face,brass,0,.626,.691,.026,.757,.027)
    for(const y of [.333,.846])block(face,basalt,0,y,.689,.41,.045,.024)
    block(face,brass,0,.664,.711,.128,.128,.029).rotation.z=Math.PI/4
    block(face,gold,0,.664,.729,.058,.058,.021).rotation.z=Math.PI/4
    part(face,lower,lime,0,.904,.681)
    for(const side of [-1,1]){
      block(face,sandstone,side*.286,.573,.681,.094,.663,.08)
      part(face,upper,sandstone,side*.2875,2.143,.555)
      block(face,ashlar,side*.2875,2.703,.6,.17,.219,.182)
    }
    block(face,sandstone,0,1.864,.555,.158,.63,.155)
    block(face,lime,0,2.108,.555,.199,.078,.182)
    block(face,ashlar,0,2.646,.6,1.24,.117,.152)
    // Round corner turrets with projecting stone courses.
    tube(face,ashlar,.598,1.39,.598,.163,.218,2.78,8)
    for(const y of [.24,1.485,2.53,2.814]){
      const r=y<1.5 ? .238 : .202
      tube(face,sandstone,.598,y,.598,r,r,.094,8)
    }
    for(const y of [.478,.942,1.29,1.954,2.317]){
      const r=.224-.0198*y
      tube(face,y<1 || y>2 ? 0xb6805b : 0xd49e6f,.598,y,.598,r,r+.003,.132,8)
    }
    tube(face,basalt,.598,2.951,.598,.037,.21,.2,8)
    stone(face,brass,.598,3.09,.598,.06,.072,.06)
  }
}

function courtyard(root:T.Group){
  const count=20, step=TAU/count
  const point=(angle:number)=>new T.Vector3(4.73*sin(angle),0,4.27*cos(angle))
  for(let i=0;i<count;i++){
    const a=point((i-.5)*step), b=point((i+.5)*step)
    const wall=group(root,(a.x+b.x)/2,0,(a.z+b.z)/2,Math.atan2(a.z-b.z,b.x-a.x))
    const w=a.distanceTo(b)
    if(i!==0){
      block(wall,i%3?ashlar:0xb17a55,0,.16,0,w,.32,.17)
      for(let j=0;j<3;j++){
        block(wall,(i+j)%2?0xd49e70:0xb57750,(j-1)*w*.266,j===1 ? .23 : .094,0,
          w*(j===1 ? .217 : .184),.103,.185)
      }
      block(wall,sandstone,0,.351,0,w,.066,.21)
    }
    const gate=i===0 || i===1
    block(wall,sandstone,-w/2,.225,0,.25,.45,.25)
    block(wall,basalt,-w/2,.484,0,.273,.068,.27)
    if(gate){
      block(wall,ashlar,-w/2,.642,0,.184,.255,.185)
      block(wall,lime,-w/2,.793,0,.234,.072,.234)
    }
  }
  for(let i=0;i<7;i++){
    const seam=i%2 ? .19 : -.19
    for(const side of [-1,1]){
      block(root,side<0?0xd4a16c:0xdcb17a,(seam+side*.6)/2,.021,3.169+i*.244,.595-side*seam,.042,.235)
    }
  }
}

/** Stylized Narga Selassie precinct, with the lakeside tower beside the forecourt. */
export function narga():T.Group{
  const root=new T.Group()
  root.name='Narga Selassie'
  sanctuary(root)
  roof(root)
  tower(root)
  courtyard(root)
  return root
}
