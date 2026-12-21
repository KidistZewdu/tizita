import * as T from 'three'
import { gsap } from 'gsap'
import { SoftwareView } from './cpu'
import { waterfront,shot,type Focus,type Light,type Pose } from './cinema'
import { bindNavigation,hitTest,type Point } from './navigation'
import { destination,withinDoorway,type Visit } from './places'
import { makeBeacons,type Beacon } from './beacons'
import { cityShot,controls,firstYear,pilot,pilotPose,tickMs,type Direction } from './skyline'
import type { Pattern } from '../lib/model'

export type { Focus,Light }
export type Comparison='years'|'plans'|null
export type ViewState={
  year:number;pattern:Pattern;demand:number;light:Light;focus:Focus
  versus:Comparison;touring:boolean;suspended:boolean;running:boolean;flying:boolean
}

const clamp=T.MathUtils.clamp
export function createAtlas(canvas:HTMLCanvasElement,before:HTMLCanvasElement,initial:ViewState,interact:()=>void,
    enter:(room:Visit)=>void,showMarkers:(pins:Beacon[],moved:boolean)=>void){
  const stage=waterfront(),{scene,camera}=stage
  const markers=makeBeacons(scene)
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
  const renderer=gl?new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}):null
  const software=renderer?null:new SoftwareView(canvas)
  if(renderer){
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFShadowMap
    renderer.setClearColor(0,0)
    camera.layers.enable(1)
  }
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
  const view=shot(initial.focus,1.7)
  const right=new T.Vector3(),up=new T.Vector3(),center=new T.Vector3()
  const sky=canvas.parentElement!
  const disc=new T.Vector3()
  let w=0,h=0,frame=0,previous=0,elapsed=0,dirty=true,inspecting=false
  let state=initial,motion:gsap.core.Timeline|undefined
  let outside:{pose:Pose;inspecting:boolean;moved:boolean}|undefined
  let moved=false
  const flight=pilot()
  let thrust=false
  function steer(direction:Direction,active:boolean){
    if(!state.flying||state.suspended)return
    if(active)flight.held.add(direction)
    else flight.held.delete(direction)
    thrust=true
    invalidate()
  }
  function brake(){
    flight.brake()
    thrust=false
    previous=0
  }
  function request(){
    if(!frame&&w&&h&&!document.hidden&&!state.suspended)frame=requestAnimationFrame(draw)
  }
  function invalidate(){dirty=true;request()}
  function render(year:number,pattern:Pattern){
    stage.dress(year,pattern,state.demand,state.light,state.running&&!reduce.matches&&!inspecting)
    stage.pose(view,w/h,state.versus?0:elapsed)
    if(renderer)renderer.render(scene,camera)
    else software!.render(scene,camera)
  }
  function draw(now:number){
    frame=0
    if(document.hidden||state.suspended)return
    const moving=thrust||(!state.versus&&!reduce.matches&&!inspecting)
    if(!dirty&&(!moving||now-previous<(renderer?32:92))){if(moving)request();return}
    const dt=previous?Math.min(.24,Math.max(0,now-previous)*.001):0
    if(moving&&!reduce.matches)elapsed+=dt
    if(thrust&&state.flying)thrust=flight.drive(view,dt)
    previous=now
    if(state.versus){
      render(state.versus==='years'?firstYear:2050,'compact')
      if(before.width!==canvas.width)before.width=canvas.width
      if(before.height!==canvas.height)before.height=canvas.height
      before.getContext('2d')?.drawImage(canvas,0,0)
    }
    render(state.versus==='plans'?2050:state.year,state.versus==='plans'?'spread':state.pattern)
    showMarkers(moved||state.versus||state.touring||state.running?[]:markers(camera,state.focus,state.year,w,h),moved)
    disc.set(-40,state.light==='dusk'?11.3:13,-62).project(camera)
    sky.style.setProperty('--sx',((disc.x+1)*50).toFixed(2)+'%')
    sky.style.setProperty('--sy',((1-disc.y)*50).toFixed(2)+'%')
    sky.style.setProperty('--glare',disc.z<1&&disc.z>0?'1':'0')
    dirty=false
    if(moving)request()
  }
  function stop(){
    motion?.kill()
    motion=undefined
  }
  function transition(next:Partial<Pose>,duration=.64){
    stop()
    if(!duration||reduce.matches){Object.assign(view,next);invalidate();return}
    const gliding=state.focus==='years'&&state.running&&duration===tickMs/1000
    motion=gsap.timeline({onUpdate:invalidate}).to(view,{...next,duration,ease:gliding?'none':'sine.inOut'})
  }
  function home(seconds=.94,arrival=false){
    outside=undefined
    inspecting=false
    moved=false
    const next=state.versus==='years'||state.focus==='future'?cityShot(w/h,2050)
      :state.focus==='years'?cityShot(w/h,state.year):shot(state.focus,w/h)
    next.yaw+=Math.round((view.yaw-next.yaw)/(Math.PI*2))*Math.PI*2
    const rolling=state.touring&&!reduce.matches&&!state.versus&&state.focus!=='years'
    if(arrival&&!reduce.matches&&state.focus==='overview'&&!state.versus){
      Object.assign(view,next,{yaw:next.yaw-.115,angle:next.angle-.042,distance:next.distance*1.13})
      seconds=5.8
    }
    transition(next,seconds)
    if(state.flying){
      stop()
      brake()
      Object.assign(view,pilotPose(next))
      moved=true
    }else if(rolling&&motion&&state.focus==='future'){
      motion.to(view,{duration:6.5,yaw:next.yaw-.42,angle:.072,
        distance:next.distance*.78,y:10.1,ease:'sine.inOut'})
    }else if(rolling&&motion){
      const direction=state.focus==='market'?-.135:.18
      motion.to(view,{duration:Math.max(1,8-seconds),yaw:next.yaw+direction,
        distance:next.distance*.91,angle:next.angle+.044,ease:'sine.inOut'})
    }
    invalidate()
  }
  const observer=new ResizeObserver(([e])=>{
    const start=!w,old=w/h
    w=Math.max(1,e.contentRect.width);h=Math.max(1,e.contentRect.height)
    const ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(3_300_000/(w*h)))
    if(renderer){renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)}
    else software!.resize(w,h,ratio,1_100_000)
    if(start||(!state.flying&&!inspecting&&Math.abs(old-w/h)>.04))home(0,start)
    invalidate()
  })
  observer.observe(canvas)
  function update(next:ViewState){
    const change=state.focus!==next.focus||state.versus!==next.versus
    const flying=state.flying!==next.flying
    const growth=state.year!==next.year&&next.focus==='years'&&!next.versus
    const touring=state.touring!==next.touring
    const returning=state.suspended&&!next.suspended
    if(!next.versus&&state.versus)before.width=before.height=1
    state=next
    if(flying||next.suspended)brake()
    if(change||touring&&state.touring)home(state.versus?0:state.touring?2.25:1.13)
    else if(flying&&state.flying){
      stop()
      inspecting=false
      moved=true
      Object.assign(view,pilotPose(view))
    }
    else if(flying)home(.85)
    else if(growth&&!state.flying)home(state.running?tickMs/1000:.26)
    else if(returning&&outside){
      inspecting=outside.inspecting
      moved=outside.moved
      transition(outside.pose,.68)
      outside=undefined
    }
    if(next.suspended)stop()
    if(change||touring||state.suspended)previous=0
    invalidate()
  }

  function takeOver(){
    stop()
    outside=undefined
    if(state.touring||state.running)interact()
  }
  function pause(){stop();interact();invalidate()}
  function shift(x:number,y:number){
    const size=2*Math.tan(camera.fov*Math.PI/360)*view.distance
    right.setFromMatrixColumn(camera.matrixWorld,0)
    up.setFromMatrixColumn(camera.matrixWorld,1)
    center.set(view.x,view.y,view.z).addScaledVector(right,x*size*w/h).addScaledVector(up,y*size)
    view.x=clamp(center.x,-105,105)
    view.y=clamp(center.y,0,30)
    view.z=clamp(center.z,-105,105)
  }
  function zoom(amount:number,point?:Point){
    if(state.suspended)return
    takeOver()
    if(state.flying){
      const delta=4.5*Math.log(amount)
      view.x=clamp(view.x-delta*Math.sin(view.yaw),-45,57)
      view.z=clamp(view.z-delta*Math.cos(view.yaw),-47,82)
      invalidate()
      return
    }
    // Dolly about the surface beneath the pointer. A new target at that
    // depth prevents the focal point from drifting through nearby geometry.
    if(!state.versus){
      const hit=hitTest(scene,camera,point??{x:0,y:0})
      if(hit){
        const depth=-hit.point.clone().applyMatrix4(camera.matrixWorldInverse).z
        const room=destination(hit,state.year)
        if(room&&withinDoorway(room.kind,depth,amount)){
          enter(room)
          return
        }
        if(point&&depth>.25&&depth<110){
          const forward=camera.getWorldDirection(center)
          forward.multiplyScalar(depth).add(camera.position)
          view.x=forward.x;view.y=forward.y;view.z=forward.z;view.distance=depth
        }
      }
    }
    inspecting=moved=true
    const distance=clamp(view.distance/amount,.48,Math.max(104,shot('compare',w/h).distance))
    if(point){
      const ratio=1-distance/view.distance
      shift(point.x*ratio,point.y*ratio)
      view.distance=distance
      invalidate()
    }else transition({distance},.27)
  }
  const unbind=bindNavigation(canvas,{
    stop:takeOver,zoom,
    tap(p){
      if(state.versus||state.suspended)return
      const hit=hitTest(scene,camera,p)
      if(!hit)return
      const {x,y,z}=hit.point,d=hit.distance
      const room=destination(hit,state.year)
      if(state.flying){if(room)enter(room);return}
      if(room){
        if(reduce.matches||d<3){enter(room);return}
        outside={pose:{...view},inspecting,moved}
        inspecting=moved=true
        transition({x,y,z,distance:clamp(d*.25,2,7)},.57)
        motion?.call(()=>enter(room))
        return
      }
      inspecting=moved=true
      transition({x,y,z,distance:clamp(d*.51,.5,d>44?62:13)},.79)
    },
    pan(x,y){
      if(state.flying)return
      inspecting=moved=true;shift(-x,y);invalidate()
    },
    rotate(x,y){
      moved=true
      view.yaw-=x*.005
      view.angle=clamp(view.angle+y*.004,state.flying?-1.35:-.18,1.43)
      invalidate()
    }
  })
  function flightKey(e:KeyboardEvent){
    const direction=e.key.toLowerCase() as Direction
    if(!state.flying||state.suspended||e.ctrlKey||e.metaKey||e.altKey||!controls.includes(direction))return
    e.preventDefault()
    steer(direction,e.type==='keydown')
  }
  function keyboard(e:KeyboardEvent){
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='Home'){takeOver();home()}
    else if(e.key==='Enter'&&!state.versus){
      const hit=hitTest(scene,camera,{x:0,y:0})
      const room=hit&&destination(hit,state.year)
      if(room){takeOver();enter(room)}
    }
    else if(e.key==='+'||e.key==='=')zoom(1.38)
    else if(e.key==='-')zoom(1/1.38)
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      takeOver()
      moved=true
      const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
      const y=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown')
      if(e.shiftKey){shift(x*.14,y*.14);invalidate()}
      else transition({yaw:view.yaw+x*.29,angle:clamp(view.angle+y*.126,-.18,1.43)},.31)
    }else return
    e.preventDefault()
  }
  function motionChanged(){if(reduce.matches)stop();invalidate()}
  canvas.addEventListener('keydown',keyboard)
  window.addEventListener('keydown',flightKey)
  window.addEventListener('keyup',flightKey)
  window.addEventListener('blur',brake)
  document.addEventListener('visibilitychange',invalidate)
  reduce.addEventListener('change',motionChanged)
  return {
    update,zoom,home:()=>home(),pause,steer,
    dispose(){
      observer.disconnect()
      cancelAnimationFrame(frame)
      stop();unbind()
      canvas.removeEventListener('keydown',keyboard)
      window.removeEventListener('keydown',flightKey)
      window.removeEventListener('keyup',flightKey)
      window.removeEventListener('blur',brake)
      document.removeEventListener('visibilitychange',invalidate)
      reduce.removeEventListener('change',motionChanged)
      stage.dispose()
      renderer?.dispose()
      software?.dispose()
    }
  }
}
