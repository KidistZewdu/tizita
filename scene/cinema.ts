import * as T from 'three'
import { makeWorld } from './world.ts'
import { horizon } from './horizon.ts'
import { sanctuaries } from './monasteries.ts'
import type { Pattern } from '../lib/model.ts'

export type Light='day'|'dusk'|'night'
export type Focus='overview'|'boat'|'market'|'church'|'future'|'compare'|'years'|keyof typeof sanctuaries
export type Pose={x:number;y:number;z:number;angle:number;yaw:number;distance:number}

const lenses:Record<Focus,Pose>={
  overview:{x:-3.68,y:3.16,z:1.45,angle:.177,yaw:.236,distance:31.5},
  boat:{x:-9.12,y:1.91,z:11.89,angle:.132,yaw:-.57,distance:10.65},
  market:{x:-5.73,y:1.57,z:4.3,angle:.208,yaw:.12,distance:7.76},
  church:{x:0,y:4.09,z:-3.13,angle:.307,yaw:-.29,distance:13.83},
  narga:{x:sanctuaries.narga.x,y:3.36,z:sanctuaries.narga.z+.65,angle:.17,yaw:.14,distance:19.75},
  ura:{x:sanctuaries.ura.x,y:3.11,z:sanctuaries.ura.z+.68,angle:.318,yaw:.31,distance:18.82},
  years:{x:3.2,y:1.98,z:-.52,angle:.442,yaw:.16,distance:32.75},
  future:{x:4.42,y:2.06,z:-1.81,angle:.544,yaw:.38,distance:34.05},
  compare:{x:4.27,y:2.55,z:-1.7,angle:.59,yaw:.085,distance:35.75}
}

export function shot(focus:Focus,aspect:number):Pose{
  const p={...lenses[focus]}
  // Preserve the action across landscape, portrait and ultrawide screens.
  const portrait=T.MathUtils.clamp((1.27-aspect)*1.25,0,1)
  if(focus==='overview'){
    p.x-=1.92*portrait
    p.y-=.32*portrait
    p.angle+=.057*portrait
    p.yaw+=.035*portrait
  }
  if(focus==='ura')p.angle+=.092*portrait
  const width={overview:1.04,boat:.88,market:1.15,church:.89,future:1.5,compare:1.62,narga:1.06,ura:.96,years:1.37}[focus]
  p.distance*=Math.max(1,Math.pow(width/aspect,.81))
  return p
}

export const lightSet={
  day:{sky:0xfff9ea,base:0xbfc8d0,strength:1.77,sun:0xffedd4,power:3.05,x:-18,y:30,z:16,haze:0xffefcf,zenith:'#60accc',horizon:'#fff0ce'},
  dusk:{sky:0xffe4d3,base:0xb7acc4,strength:1.89,sun:0xffc282,power:3.34,x:-32,y:15,z:7,haze:0xffba82,zenith:'#97799a',horizon:'#ffca83'},
  night:{sky:0x9cc8f6,base:0xa294c1,strength:.84,sun:0xb4d4ff,power:1.27,x:19,y:24,z:-14,haze:0x43597a,zenith:'#08162f',horizon:'#5f7593'}
}

export function waterfront(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(36,1,.045,320)
  const sky=new T.HemisphereLight(),sun=new T.DirectionalLight()
  const fog=new T.Fog(0xffbc88,38,126)
  scene.fog=fog
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{top:38,bottom:-38,left:-38,right:38,near:.1,far:137})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.00021
  sun.shadow.normalBias=.021
  scene.add(sky,sun)
  const world=makeWorld(scene),distance=horizon(scene)
  const target=new T.Vector3()
  let current=''
  function dress(year:number,pattern:Pattern,demand:number,light:Light,playing=false){
    const key=[year,pattern,demand,light,playing].join()
    if(key===current)return
    current=key
    const l=lightSet[light]
    sky.color.set(l.sky)
    sky.groundColor.set(l.base)
    sky.intensity=l.strength
    sun.color.set(l.sun)
    sun.intensity=l.power
    sun.position.set(l.x,l.y,l.z).multiplyScalar(1.8)
    fog.color.set(l.haze)
    distance.update(light)
    world.update(year,pattern,demand,light,playing)
  }
  function pose(p:Pose,aspect:number,seconds:number){
    camera.aspect=aspect
    camera.fov=36
    camera.updateProjectionMatrix()
    target.set(p.x,p.y,p.z)
    camera.position.setFromSphericalCoords(p.distance,Math.PI/2-p.angle,p.yaw).add(target)
    camera.position.y=Math.max(.085,camera.position.y)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    // Free flight shortens the look vector without moving the eye. Anchor
    // haze to the distance from the city so switching modes keeps it clear.
    const range=Math.max(25,p.distance,Math.hypot(camera.position.x-9,camera.position.z+4))
    fog.near=range*1.19
    fog.far=range+94
    world.animate(seconds)
    distance.animate(seconds,camera.position)
    world.surface(camera)
  }
  function dispose(){
    scene.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      o.geometry.dispose()
      for(const mat of Array.isArray(o.material)?o.material:[o.material])mat.dispose()
    })
    sun.shadow.dispose()
  }
  return {scene,camera,dress,pose,dispose}
}
