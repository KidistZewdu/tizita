import * as T from 'three'
import { gsap } from 'gsap'
import { SoftwareView } from './cpu.ts'
import { bindNavigation,pick,type Point } from './navigation.ts'
import { roomScene,type RoomPose } from './rooms.ts'
import type { Visit } from './places.ts'

const clamp=T.MathUtils.clamp

export function createInsideView(canvas:HTMLCanvasElement,visit:Visit,onEye:(value:boolean)=>void,
    onSpin:(value:boolean)=>void){
  let studio=roomScene(visit)
  const context=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'})
  const gpu=context?new T.WebGLRenderer({canvas,context,antialias:true,alpha:true}):null
  const cpu=gpu?null:new SoftwareView(canvas)
  if(gpu){
    gpu.shadowMap.enabled=true
    gpu.shadowMap.type=T.PCFShadowMap
    gpu.setClearColor(0,0)
  }
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
  const view=studio.initial(false)
  const entrance=performance.now()
  let eye=false,spin=false,frame=0,w=0,h=0,previous=0
  let tween:gsap.core.Tween|undefined
  function draw(time:number){
    frame=0
    if(!w||!h||document.hidden)return
    if(spin){
      view.yaw+=(eye?-.18:.24)*Math.min(.08,(time-previous)/1000)
      dirty()
    }
    previous=time
    studio.pose(view,w/h,eye)
    if(gpu)gpu.render(studio.scene,studio.camera)
    else cpu!.render(studio.scene,studio.camera,11.2)
  }
  function dirty(){if(!frame)frame=requestAnimationFrame(draw)}
  function stop(){
    tween?.kill()
    if(spin){spin=false;onSpin(false)}
  }
  function transition(p:Partial<RoomPose>,duration=.37){
    stop()
    if(reduce.matches){Object.assign(view,p);dirty();return}
    tween=gsap.to(view,{...p,duration,ease:'sine.inOut',onUpdate:dirty})
  }
  function reveal(){
    stop()
    Object.assign(view,studio.initial(eye))
    if(!reduce.matches){
      const {yaw}=view
      view.yaw-=eye?.14:.24
      view.zoom=.92
      transition({yaw,zoom:1},.72)
    }
    dirty()
  }
  function switchView(){
    eye=!eye
    onEye(eye)
    reveal()
  }
  function automatic(){
    if(spin){stop();return}
    stop()
    spin=true
    onSpin(true)
    dirty()
  }
  function reset(){
    const next=studio.initial(eye)
    next.yaw+=Math.round((view.yaw-next.yaw)/(2*Math.PI))*2*Math.PI
    transition(next,.55)
  }
  function pan(dx:number,dy:number){
    if(eye)return
    const {camera,bounds}=studio
    const focus=new T.Vector3(view.x,view.y,view.z)
    const span=2*Math.tan(camera.fov*Math.PI/360)*focus.distanceTo(camera.position)
    const axis=new T.Vector3()
    focus.addScaledVector(axis.setFromMatrixColumn(camera.matrixWorld,0),-dx*span*w/h)
    focus.addScaledVector(axis.setFromMatrixColumn(camera.matrixWorld,1),dy*span)
    focus.clamp(bounds.min,bounds.max)
    view.x=focus.x;view.y=focus.y;view.z=focus.z
    dirty()
  }
  function zoom(factor:number,anchor?:Point){
    // A trackpad fling on the city can outlast the transition indoors.
    if(anchor&&performance.now()-entrance<380)return
    stop()
    const scale=clamp(view.zoom*factor,1,eye?3.8:5.4)
    const base=studio.initial(eye)
    if(!anchor){
      const c=scale===1?{x:base.x,y:base.y,z:base.z}:{}
      transition({...c,zoom:scale},.24)
      return
    }
    // Preserve the screen-space anchor by shifting the camera target as
    // the lens changes. Backing all the way out recenters the miniature.
    if(!eye){
      const ratio=1-view.zoom/scale
      pan(-anchor.x*ratio,anchor.y*ratio)
      if(scale===1){view.x=base.x;view.y=base.y;view.z=base.z}
    }else{
      // Turn the lens towards the detail under the pointer as it magnifies.
      const half=Math.tan(studio.camera.fov*Math.PI/360)
      const offset=(v:number)=>Math.atan(2*v*half)-Math.atan(2*v*half*view.zoom/scale)
      view.yaw-=offset(anchor.x*w/h)
      view.pitch=clamp(view.pitch-offset(anchor.y),-1.22,1.39)
    }
    view.zoom=scale
    dirty()
  }
  function rotate(dx:number,dy:number){
    view.yaw+=(eye?1:-1)*dx*.006
    view.pitch=clamp(view.pitch+(eye?-1:1)*dy*.005,eye?-1.22:.095,1.39)
    dirty()
  }
  function tap(point:Point){
    const hit=pick(studio.scene,studio.camera,point)
    if(!hit||view.zoom>3.6){reset();return}
    const zoom=Math.min(eye?3.8:5.4,view.zoom*1.82)
    if(!eye){
      transition({x:hit.x,y:hit.y,z:hit.z,zoom})
    }else{
      const d=hit.sub(studio.camera.position).normalize()
      const angle=Math.atan2(-d.x,-d.z)-view.yaw
      transition({yaw:view.yaw+Math.atan2(Math.sin(angle),Math.cos(angle)),pitch:Math.asin(-d.y),zoom})
    }
  }
  const unbind=bindNavigation(canvas,{stop,zoom,pan,rotate,tap})
  function keyboard(e:KeyboardEvent){
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(e.key==='Home'||e.key==='0')reset()
    else if(e.key==='Enter')switchView()
    else if(e.key==='+'||e.key==='=')zoom(1.42)
    else if(e.key==='-')zoom(1/1.42)
    else if(e.key===' ')automatic()
    else if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
      stop()
      const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
      const y=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown')
      if(e.shiftKey&&!eye)pan(-x*.12,y*.12)
      else transition({yaw:view.yaw+(eye?-1:1)*x*.24,
        pitch:clamp(view.pitch+(eye?-1:1)*y*.145,eye?-1.22:.095,1.39)},.21)
    }else return
    e.preventDefault()
  }
  const observer=new ResizeObserver(([e])=>{
    w=e.contentRect.width;h=e.contentRect.height
    if(!w||!h)return
    const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3_200_000/(w*h)))
    if(gpu){gpu.setPixelRatio(ratio);gpu.setSize(w,h,false)}
    else cpu!.resize(w,h,ratio,1_900_000)
    dirty()
  })
  observer.observe(canvas)
  canvas.addEventListener('keydown',keyboard)
  document.addEventListener('visibilitychange',dirty)
  reduce.addEventListener('change',stop)
  reveal()
  return {
    zoom,reset,switchView,automatic,stop,
    select(next:Visit){
      if(visit===next)return
      visit=next
      studio.dispose()
      studio=roomScene(next)
      reveal()
    },
    dispose(){
      observer.disconnect()
      stop()
      cancelAnimationFrame(frame)
      unbind()
      canvas.removeEventListener('keydown',keyboard)
      document.removeEventListener('visibilitychange',dirty)
      reduce.removeEventListener('change',stop)
      studio.dispose()
      cpu?.dispose()
      gpu?.dispose()
    }
  }
}
