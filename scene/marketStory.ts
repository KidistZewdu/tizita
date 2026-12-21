import * as T from 'three'
import { SoftwareView } from './cpu.ts'
import { marketPeople } from './marketPeople.ts'
import { marketSet } from './marketSet.ts'
import { bindNavigation, zoomShift, type Point } from './navigation.ts'

export const duration=12

export function marketScene(){
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-3,3,1.6,-1.6,.1,180)
  const sun=new T.DirectionalLight(0xffefd1,2.38)
  sun.position.set(-4,7,4)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:27})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.008
  sun.shadow.bias=-.00015
  sun.shadow.mapSize.set(1024,1024)
  scene.add(sun,new T.HemisphereLight(0xfff9ef,0xedd2bb,1.95),marketSet())
  const people=marketPeople(scene)
  function pose(seconds:number,aspect:number,yaw=0,pitch=0){
    const t=T.MathUtils.clamp(seconds,0,duration)
    people.pose(t)
    // Track the approach, then bring the viewer closer for the exchange.
    const meet=T.MathUtils.smoothstep(t,0,5.92)-T.MathUtils.smoothstep(t,6.58,12)
    const portrait=1-T.MathUtils.smoothstep(aspect,.52,1.42)
    const mid=(people.shopper.root.position.x+people.seller.root.position.x)/2
    const track=-.52+.47*T.MathUtils.smoothstep(t,0,3.5)-.26*T.MathUtils.smoothstep(t,9,12)
    const x=T.MathUtils.lerp(track,mid,portrait)
    const center=1.03-.14*meet
    // Keep both faces in the portrait frame as the shopper moves. The camera
    // actually travels around their meeting point, revealing the stall sides.
    const span=people.seller.root.position.x-mid+.61
    const half=Math.max(1.6-.2*meet,T.MathUtils.lerp(2.38-.78*meet,span,portrait)/aspect)
    const theta=yaw+.115-.19*meet-.045*t/duration
    const phi=.165+pitch
    const radius=80*Math.cos(phi)
    camera.top=half;camera.bottom=-half
    camera.right=half*aspect;camera.left=-camera.right
    camera.position.set(x+radius*Math.sin(theta),center+80*Math.sin(phi),radius*Math.cos(theta))
    camera.lookAt(x,center,0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function dispose(){
    scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}})
    sun.shadow.dispose()
  }
  return {scene,camera,people,pose,dispose}
}

export function createMarketView(canvas:HTMLCanvasElement,progress:(time:number,playing:boolean)=>void){
  const stage=marketScene()
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  const gpu=context?new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}):null
  const software=gpu?null:new SoftwareView(canvas)
  if(gpu){
    gpu.shadowMap.enabled=true
    gpu.shadowMap.type=T.PCFShadowMap
    gpu.setClearColor(0,0)
  }
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  let width=0,height=0,frame=0,last:number|null=null
  let playing=!reduced.matches,time=playing?0:6.2
  let scale=1,offsetX=0,offsetY=0,yaw=0,pitch=0
  function schedule(){
    if(!frame&&width&&height&&!document.hidden)frame=requestAnimationFrame(paint)
  }
  function paint(now:number){
    frame=0
    if(document.hidden)return
    if(playing&&last!==null){
      const dt=now-last
      if(dt<(gpu?31:53)){schedule();return}
      time=Math.min(duration,time+dt/1000)
      if(time>=duration)playing=false
    }
    last=now
    stage.pose(time,width/height,yaw,pitch)
    const camera=stage.camera
    camera.translateX(camera.right*2*offsetX)
    camera.translateY(camera.top*2*offsetY)
    camera.zoom=scale
    camera.updateProjectionMatrix()
    if(gpu)gpu.render(stage.scene,stage.camera)
    else software!.render(stage.scene,stage.camera,8)
    progress(time,playing)
    if(playing)schedule()
  }
  function refresh(){last=null;schedule()}
  const observer=new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;height=entry.contentRect.height
    if(!width||!height)return
    if(gpu){
      gpu.setPixelRatio(Math.min(window.devicePixelRatio||1,2,Math.sqrt(1_650_000/(width*height))))
      gpu.setSize(width,height,false)
    }else software!.resize(width,height,1,530000)
    refresh()
  })
  observer.observe(canvas)
  function play(run:boolean){
    if(run&&time>=duration)time=0
    playing=run
    refresh()
  }
  function motion(){if(reduced.matches)play(false)}
  function constrain(){
    const limit=.5-.5/scale
    offsetX=T.MathUtils.clamp(offsetX,-limit,limit)
    offsetY=T.MathUtils.clamp(offsetY,-limit,limit)
    refresh()
  }
  function zoom(factor:number,point?:Point){
    const next=T.MathUtils.clamp(scale*factor,1,8)
    if(point){
      const shift=zoomShift(scale,next,point)
      offsetX+=shift.x/scale;offsetY+=shift.y/scale
    }
    if(next>1)playing=false
    scale=next
    constrain()
  }
  function pan(dx:number,dy:number){
    playing=false
    if(scale===1){
      yaw=T.MathUtils.clamp(yaw-dx*1.9,-.58,.58)
      pitch=T.MathUtils.clamp(pitch+dy*.75,-.09,.25)
    }else{
      offsetX-=dx/scale;offsetY+=dy/scale
    }
    constrain()
  }
  function reset(){
    yaw=pitch=offsetX=offsetY=0
    scale=1
    refresh()
  }
  const unbind=bindNavigation(canvas,{
    stop(){},zoom,pan,
    tap(p){
      offsetX+=p.x/scale;offsetY+=p.y/scale
      zoom(2)
    }
  })
  function keys(e:KeyboardEvent){
    if(e.ctrlKey||e.metaKey||e.altKey)return
    switch(e.key){
      case '+':case '=':zoom(1.5);break
      case '-':zoom(1/1.5);break
      case '0':case 'Home':reset();break
      case 'ArrowRight':pan(-.15,0);break
      case 'ArrowLeft':pan(.15,0);break
      case 'ArrowUp':pan(0,.15);break
      case 'ArrowDown':pan(0,-.15);break
      case ' ':play(!playing);break
      default:return
    }
    e.preventDefault()
  }
  canvas.addEventListener('keydown',keys)
  reduced.addEventListener('change',motion)
  document.addEventListener('visibilitychange',refresh)
  return {
    play,zoom,reset,
    seek(t:number){
      time=T.MathUtils.clamp(t,0,duration)
      play(false)
    },
    dispose(){
      observer.disconnect()
      unbind()
      canvas.removeEventListener('keydown',keys)
      reduced.removeEventListener('change',motion)
      document.removeEventListener('visibilitychange',refresh)
      cancelAnimationFrame(frame)
      stage.dispose()
      gpu?.dispose()
      software?.dispose()
    }
  }
}
