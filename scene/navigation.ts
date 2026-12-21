import * as T from 'three'

// Camera gestures use normalized canvas coordinates. The atlas can rotate on
// drag while a close-up shot can pan using exactly the same touch controls.
export type Point={x:number;y:number}
type Navigation={
  stop():void
  tap(p:Point):void
  zoom(factor:number,p?:Point):void
  pan(dx:number,dy:number):void
  rotate?:(dx:number,dy:number)=>void
}

export function bindNavigation(canvas:HTMLCanvasElement,actions:Navigation) {
  const win=canvas.ownerDocument?.defaultView
  const touches=new Map<number,Point>()
  let tap:Point|null=null
  let pinch:ReturnType<typeof pair>=null
  let scroll:{amount:number;point:Point}|null=null
  let frame:number|undefined,control=false
  function normalized(p:Point){
    const box=canvas.getBoundingClientRect()
    return {x:(p.x-box.left)/box.width-.5,y:.5-(p.y-box.top)/box.height}
  }
  function pair(){
    const [a,b]=touches.values()
    return a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(b.x-a.x,b.y-a.y)}:null
  }
  function discard(){
    if(frame!==undefined)win?.cancelAnimationFrame(frame)
    frame=undefined
    pinch=scroll=null
  }
  // Each zoom may pick a surface using the last rendered camera. Combine
  // movement before the next frame so successive picks cannot undo each other.
  function flush(){
    const old=pinch,wheel=scroll
    discard()
    if(wheel?.amount){
      actions.zoom(Math.exp(T.MathUtils.clamp(wheel.amount,-.5,.5)),wheel.point)
    }
    if(!old)return
    const now=pair()
    if(!now)return
    if(old.d>3&&now.d>3&&old.d!==now.d)actions.zoom(now.d/old.d,normalized(old))
    if(now.x!==old.x||now.y!==old.y)actions.pan((now.x-old.x)/canvas.clientWidth,(now.y-old.y)/canvas.clientHeight)
  }
  function schedule(){
    if(!win){flush();return}
    frame??=win.requestAnimationFrame(flush)
  }
  function down(e:PointerEvent){
    if(e.button!==0)return
    if(scroll)discard()
    actions.stop()
    canvas.setPointerCapture(e.pointerId)
    const p={x:e.clientX,y:e.clientY}
    touches.set(e.pointerId,p)
    // A touch that brings the controls back should not dive into a room.
    // Keep tracking the pointer so dragging and pinching still work.
    const wake=e.pointerType==='touch'&&canvas.closest?.('.quiet')&&!win?.matchMedia('(prefers-reduced-motion: reduce)').matches
    tap=touches.size===1&&e.isPrimary!==false&&!wake?p:null
  }
  function move(e:PointerEvent){
    const prev=touches.get(e.pointerId)
    if(!prev)return
    const x=e.clientX,y=e.clientY
    if(tap&&Math.hypot(x-tap.x,y-tap.y)<5)return
    tap=null
    if(touches.size>=2){
      pinch??=pair()
      touches.set(e.pointerId,{x,y})
      schedule()
      return
    }
    touches.set(e.pointerId,{x,y})
    if(actions.rotate&&!e.shiftKey)actions.rotate(x-prev.x,y-prev.y)
    else actions.pan((x-prev.x)/canvas.clientWidth,(y-prev.y)/canvas.clientHeight)
  }
  function up(e:PointerEvent){
    if(!touches.has(e.pointerId))return
    if(pinch)flush()
    touches.delete(e.pointerId)
    if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<5)actions.tap(normalized(tap))
    tap=null
  }
  function cancel(e:PointerEvent){
    if(!touches.delete(e.pointerId))return
    tap=null
    discard()
  }
  function reset(){
    control=false
    touches.clear()
    tap=null
    discard()
  }
  function modifier(e:KeyboardEvent){
    if(e.key==='Control')control=e.type==='keydown'
  }
  function wheel(e:WheelEvent){
    // Trackpads can synthesize small Ctrl+pixel wheel events without a
    // physical key press. Leave keyboard modifiers and mouse steps native.
    if(e.metaKey||e.ctrlKey&&(control||e.shiftKey||e.altKey||e.deltaMode!==0||Math.abs(e.deltaY)>=50))return
    if(!e.deltaY)return
    e.preventDefault()
    if(touches.size>=2)return
    tap=null
    if(!scroll)actions.stop()
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1)
    const step=T.MathUtils.clamp(-delta*(e.ctrlKey?.01:.002),-.36,.36)
    scroll={amount:(scroll?.amount??0)+step,point:normalized({x:e.clientX,y:e.clientY})}
    schedule()
  }
  win?.addEventListener('keydown',modifier,true)
  win?.addEventListener('keyup',modifier,true)
  win?.addEventListener('blur',reset)
  canvas.addEventListener('pointerdown',down)
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('pointerup',up)
  canvas.addEventListener('pointercancel',cancel)
  canvas.addEventListener('lostpointercapture',cancel)
  canvas.addEventListener('wheel',wheel,{passive:false})
  return ()=>{
    reset()
    win?.removeEventListener('keydown',modifier,true)
    win?.removeEventListener('keyup',modifier,true)
    win?.removeEventListener('blur',reset)
    canvas.removeEventListener('pointerdown',down)
    canvas.removeEventListener('pointermove',move)
    canvas.removeEventListener('pointerup',up)
    canvas.removeEventListener('pointercancel',cancel)
    canvas.removeEventListener('lostpointercapture',cancel)
    canvas.removeEventListener('wheel',wheel)
  }
}

// For orthographic projection the displacement on the view plane is
// independent of depth. Moving the centre by this fraction of the old
// frustum keeps a wheel or pinch target under the pointer.
export function zoomShift(oldZoom:number,newZoom:number,point:Point){
  const scale=1-oldZoom/newZoom
  return {x:point.x*scale,y:point.y*scale}
}

export function hitTest(scene:T.Scene,camera:T.OrthographicCamera|T.PerspectiveCamera,p:Point){
  const ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2(2*p.x,2*p.y),camera)
  const visible:T.Mesh[]=[]
  scene.traverseVisible(o=>{if(o instanceof T.Mesh&&o.material.visible!==false&&o.layers.test(camera.layers)&&!o.userData.ignorePick)visible.push(o)})
  return ray.intersectObjects(visible,false)[0]
}

export function pick(scene:T.Scene,camera:T.OrthographicCamera|T.PerspectiveCamera,p:Point){
  return hitTest(scene,camera,p)?.point
}
