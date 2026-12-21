import * as T from 'three'
import type { Focus } from './cinema.ts'
import type { Entry,FaceRange,RoomKind,Visit } from './places.ts'

export type Beacon={room:Visit;x:number;y:number}

type Target={object:T.Object3D;entry:Entry}

// Local points on the canopies, roofs and sail. The two town landmarks share
// a baked shoreline, while each island and the boat have their own transforms.
const anchors={
  church:[0,4.5,-3.13],
  market:[-7,2.27,3.24],
  sailboat:[.92,1.22,.255],
  narga:[0,4.62,0],
  tower:[-3.28,4.2,1.8],
  ura:[0,4.25,0]
} as const
type Landmark=keyof typeof anchors

export function makeBeacons(scene:T.Scene){
  const targets=new Map<RoomKind,Target>()
  const district=scene.getObjectByName('Modeled building sites')
  const point=new T.Vector3()
  scene.traverse(object=>{
    const entry:Entry|undefined=object.userData.entry
    if(entry?.kind==='sailboat')targets.set(entry.kind,{object,entry})
    // Use the island itself for Ura so the anchor survives roof replacement.
    const regions:FaceRange[]|undefined=object.userData.regions
    for(const {entry} of regions??[]){
      if(entry.kind in anchors)targets.set(entry.kind,{object,entry})
    }
  })

  return (camera:T.PerspectiveCamera,focus:Focus,year:number,width:number,height:number):Beacon[]=>{
    const pins:Beacon[]=[]
    if(focus==='compare'||width<64||height<278)return pins
    function project(object:T.Object3D,entry:Entry,u:number,v:number,w:number){
      if(!object.visible)return false
      object.localToWorld(point.set(u,v,w)).project(camera)
      if(!(point.z>=-1&&point.z<=1))return false
      const x=(1+point.x)*width*.5,y=(1-point.y)*height*.5
      // The 32 px button sits 27 px above the target. Leave the top bar,
      // bottom actions and the light switch at the lower right accessible.
      if(x<32||x>width-32||y<148||y>height-130)return false
      if(x>width-82&&y>height-235)return false
      if(pins.some(pin=>(x-pin.x)**2+(y-pin.y)**2<84**2))return false
      pins.push({room:{...entry,year:entry.year??year,floor:entry.levels-1},x,y})
      return true
    }
    function mark(kind:Landmark){
      const target=targets.get(kind)
      if(!target)return false
      const [x,y,z]=anchors[kind]
      return project(target.object,target.entry,x,y,z)
    }
    // Parcel meshes are created lazily and retired during timeline playback.
    // Prefer the front house and fall back to the west ridge on narrow screens.
    function home(){
      if(!district?.visible)return
      for(const seed of [1,3]){
        const object=district.children.find(o=>o.visible&&o.userData.entry?.seed===seed)
        if(!object)continue
        const entry:Entry=object.userData.entry
        const y=entry.kind==='tukul'?1.75:entry.kind==='cottage'?1.79:entry.levels*.87-.06
        if(project(object,entry,seed===3?.59:0,y,0))return
      }
    }
    switch(focus){
      case 'overview':
        home()
        mark('church')
        mark('sailboat')
        mark('market')
        if(!mark('narga'))mark('ura')
        break
      case 'years':
      case 'future':{
        home()
        mark('church')
        const stall=targets.get('market')
        if(stall&&!mark('market'))project(stall.object,stall.entry,-5.17,2.17,3.18)
        break
      }
      case 'boat':{
        // This lens looks nearly along the boom. Pin the mast instead.
        const boat=targets.get('sailboat')
        if(boat)project(boat.object,boat.entry,.15,2.16,0)
        break
      }
      case 'narga':mark('narga');mark('tower');break
      default:mark(focus)
    }
    return pins
  }
}
