import * as T from 'three'
import { bake,block,part,rod,tube,TAU } from './shapes.ts'
import { surroundings } from './roomSurroundings.ts'
import { placeNames,type RoomKind,type Visit } from './places.ts'
import { residence } from './residences.ts'
import { churchInterior } from './churchInterior.ts'
import { lakeInterior } from './lakeInterior.ts'

export type RoomPose={yaw:number;pitch:number;zoom:number;x:number;y:number;z:number}
type Point=[number,number,number]
type Seat=[Point,Point]
const seats:Partial<Record<RoomKind,Seat>>={
  market:[[0,1.56,1.98],[-.26,1.15,-.85]], wharf:[[0,1.51,1.78],[0,.96,-1.24]],
  ferry:[[-1.98,1.43,0],[1.66,.98,0]], bus:[[-1.66,1.35,0],[1.92,.88,0]],
  taxi:[[-.82,1.43,.49],[1.54,1.05,.08]], sailboat:[[-1.93,1.21,.36],[.68,.53,.05]],
  tankwa:[[1.7,1.01,0],[-.62,.2,0]],tower:[[0,1.48,1.59],[0,1.65,-.2]]
}
function model({kind,seed,year,floor}:Visit){
  switch(kind){
    case 'church':case 'narga':case 'ura':case 'tower':return churchInterior(kind,year)
    case 'tukul':case 'cottage':case 'apartment':case 'solar':return residence(kind,seed,floor)
    default:return lakeInterior(kind,year)
  }
}

// The cutaway is open to the camera. From inside, timberwork closes the
// roof above the visitor without casting the whole room into hard shadow.
function rafters(kind:RoomKind,height:number){
  const g=new T.Group()
  const timber=0x79422b,reed=0xd7984a
  if(['tukul','narga','church','ura'].includes(kind)){
    const h=kind==='tukul'?1.75:1.42
    part(g,new T.CylinderGeometry(.08,3.14,h,32,1,true),
      kind==='tukul'?0xb9773a:0x97603a,0,height+h*.5,0)
    for(let i=0;i<20;i++){
      const a=i*TAU/20
      rod(g,timber,[3.02*Math.sin(a),height-.06,3.02*Math.cos(a)],[0,height+h-.12,0],.072)
    }
    tube(g,reed,0,height+h-.19,0,.27,.19,.18,16)
  }else if(kind==='ferry'||kind==='bus'||kind==='taxi'){
    const [x,w]=kind==='ferry'?[-.26,3.81]:kind==='bus'?[0,4.92]:[-.43,3.44]
    block(g,kind==='taxi'?0x23424a:0xfff2d2,x,1.845,0,w,.112,2.16)
    for(const offset of [-.37,-.12,.12,.37]){
      block(g,0x627681,x+w*offset,1.777,0,.063,.067,2.11)
      block(g,0xffed9e,x+w*offset,1.736,0,.052,.017,.31)
    }
  }else if(['cottage','apartment','solar','tower'].includes(kind)){
    const w=kind==='tower'?4:6,d=kind==='tower'?4:5.2
    block(g,kind==='cottage'?0xcc9f69:0xffe7bf,0,height+.025,0,w+.06,.13,d+.06)
    for(let i=-2;i<=2;i++)block(g,timber,i*w*.19,height-.072,0,.095,.16,d)
  }else return null
  const mesh=bake(g,'Timber roof structure')
  mesh.castShadow=false
  return mesh
}

const clamp=T.MathUtils.clamp

export function roomScene(visit:Visit){
  const {kind}=visit
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(36,1,.015,130)
  const sun=new T.DirectionalLight(0xffe1ad,2.77)
  sun.position.set(4,8,5)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{top:5.6,bottom:-5.6,left:-5.6,right:5.6,near:.1,far:26})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1536,1536)
  sun.shadow.bias=-.00018
  sun.shadow.normalBias=.009
  const sky=new T.HemisphereLight(0xfff9e9,0xe6bcac,2.21)
  scene.add(sun,sky)
  const room=model(visit)
  const panels:{angle:number;mesh:T.Mesh}[]=[]
  room.updateMatrixWorld(true)
  for(const child of [...room.children]){
    if(!(child instanceof T.Group)||!Number.isFinite(child.userData.wall))continue
    const mesh=bake(child,'Wall '+panels.length)
    panels.push({mesh,angle:child.userData.wall})
    scene.add(mesh)
    room.remove(child)
  }
  const fixed=bake(room,placeNames[kind])
  scene.add(fixed)
  const bounds=new T.Box3().setFromObject(fixed)
  for(const panel of panels)bounds.expandByObject(panel.mesh)
  const height=bounds.max.y
  const roof=rafters(kind,height)
  if(roof)scene.add(roof)
  let landscape:T.Group|undefined
  const [eye,aim]=seats[kind]??(
    ['narga','church','ura'].includes(kind)?[[0,1.45,2.16],[0,1.38,-.2]]:[[0,1.45,1.82],[0,.94,-.75]]
  )
  const aimDirection=new T.Vector3().fromArray(aim).sub(new T.Vector3().fromArray(eye)).normalize()
  const middle=bounds.getCenter(new T.Vector3())
  const size=bounds.getSize(new T.Vector3())
  const radius=Math.hypot(size.x,size.z)*.5
  const focus=new T.Vector3()
  function initial(inside:boolean):RoomPose{
    return inside?{x:eye[0],y:eye[1],z:eye[2],yaw:Math.atan2(-aimDirection.x,-aimDirection.z),
      pitch:Math.asin(-aimDirection.y),zoom:1}:
      {x:middle.x,y:middle.y-.18,z:middle.z,yaw:.42,pitch:.52,zoom:1}
  }
  function pose(p:RoomPose,aspect:number,inside:boolean){
    camera.aspect=aspect
    const angle=inside?clamp(67+Math.max(0,1-aspect)*47,60,98):36
    const half=Math.tan(angle*Math.PI/360)
    camera.fov=360/Math.PI*Math.atan(half/p.zoom)
    camera.updateProjectionMatrix()
    if(inside){
      if(!landscape&&kind in seats){
        landscape=surroundings(kind)
        scene.add(landscape)
      }
      camera.position.set(p.x,p.y,p.z)
      camera.rotation.order='YXZ'
      camera.rotation.set(-p.pitch,p.yaw,0)
    }else{
      // Fit the furthest plinth corner across portrait, square and landscape.
      // Zoom changes the lens, keeping the camera clear of the wall panels.
      const width=radius*1.08/(half*aspect)+1.35
      const depth=(size.y*.44+radius*.48)/half+2.15
      focus.set(p.x,p.y,p.z)
      camera.position.setFromSphericalCoords(Math.max(width,depth),Math.PI/2-p.pitch,p.yaw).add(focus)
      camera.lookAt(focus)
    }
    camera.updateMatrixWorld()
    for(const {mesh,angle} of panels){
      const facing=Math.cos(p.yaw-angle)
      const scale=inside?1:1-T.MathUtils.smoothstep(facing,-.02,.37)
      mesh.visible=scale>.025
      mesh.scale.y=Math.max(.01,scale)
    }
    if(roof)roof.visible=inside
    if(landscape)landscape.visible=inside
    sky.intensity=inside?2.65:2.21
    sun.intensity=inside?2.13:2.77
  }
  function dispose(){
    scene.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      o.geometry.dispose()
      o.material.dispose()
    })
    sun.shadow.dispose()
  }
  return {scene,camera,pose,initial,bounds,dispose}
}
