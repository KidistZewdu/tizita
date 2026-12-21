import test from 'node:test'
import assert from 'node:assert/strict'
import { bindNavigation } from '../scene/navigation.ts'

// Offset the canvas so a gesture anchored to the viewport would fail.
function setup(t,orbit=true){
  const frames=new Map(),calls=[],captured=[]
  let next=0
  const win=Object.assign(new EventTarget(),{
    requestAnimationFrame(fn){frames.set(++next,fn);return next},
    cancelAnimationFrame(id){frames.delete(id)}
  })
  const canvas=Object.assign(new EventTarget(),{
    ownerDocument:{defaultView:win},clientWidth:400,clientHeight:200,
    getBoundingClientRect:()=>({left:40,top:20,width:400,height:200}),
    setPointerCapture(id){captured.push(id)}
  })
  const log=name=>(...args)=>calls.push([name,...args])
  const release=bindNavigation(canvas,{
    stop:log('stop'),tap:log('tap'),pan:log('pan'),zoom:log('zoom'),
    rotate:orbit?log('rotate'):undefined
  })
  t.after(release)
  function draw(){
    for(const [id,fn] of [...frames]){
      frames.delete(id)
      fn()
    }
  }
  function send(target,type,props){
    const e=Object.assign(new Event(type,{cancelable:true}),props)
    target.dispatchEvent(e)
    return e.defaultPrevented
  }
  const pointer=(type,id,x,y,props)=>send(canvas,type,{
    pointerType:'touch',pointerId:id,isPrimary:id===1,button:0,clientX:x,clientY:y,...props
  })
  const wheel=(deltaY,props)=>send(canvas,'wheel',{deltaY,deltaMode:0,clientX:340,clientY:70,...props})
  const key=type=>send(win,type,{key:'Control'})
  return {calls,captured,draw,pointer,wheel,key,blur:()=>send(win,'blur'),release,canvas,win}
}

test('a touch reveals idle controls without moving the camera and the next touch selects',t=>{
  const {pointer,calls,canvas,win}=setup(t)
  canvas.closest=()=>true
  win.matchMedia=()=>({matches:false})
  pointer('pointerdown',1,140,70)
  pointer('pointerup',1,140,70)
  assert.deepEqual(calls.splice(0),[['stop']])
  canvas.closest=()=>false
  pointer('pointerdown',1,140,70)
  pointer('pointerup',1,140,70)
  assert.deepEqual(calls,[['stop'],['tap',{x:-.25,y:.25}]])
})

test('a tap is immediate, while a drag or Shift-drag cannot also enter a room',t=>{
  const {pointer,calls,captured}=setup(t)
  pointer('pointerdown',1,140,70)
  pointer('pointermove',1,142,71)
  pointer('pointerup',1,142,71)
  assert.deepEqual(calls.splice(0),[['stop'],['tap',{x:-.25,y:.25}]])
  for(const shiftKey of [false,true]){
    const mouse={pointerType:'mouse',shiftKey}
    pointer('pointerdown',1,140,70,mouse)
    pointer('pointermove',1,180,50,mouse)
    pointer('pointerup',1,140,70,mouse)
  }
  assert.deepEqual(captured,[1,1,1])
  assert.deepEqual(calls,[['stop'],['rotate',40,-20],['stop'],['pan',.1,-.1]])
})

test('one finger pans a close-up that has no orbit control',t=>{
  const {pointer,calls}=setup(t,false)
  pointer('pointerdown',1,140,70)
  pointer('pointermove',1,160,60)
  pointer('pointerup',1,160,60)
  assert.deepEqual(calls,[['stop'],['pan',.05,-.05]])
})

test('pinch uses the full change in distance and centroid since the previous frame',t=>{
  const {pointer,draw,calls}=setup(t)
  pointer('pointerdown',1,90,70)
  pointer('pointerdown',2,190,70)
  pointer('pointermove',1,85,80)
  pointer('pointermove',2,220,80)
  pointer('pointermove',1,80,90)
  pointer('pointermove',2,280,90)
  draw()
  assert.deepEqual(calls.splice(0),[['stop'],['stop'],['zoom',2,{x:-.25,y:.25}],['pan',.1,.1]])
  pointer('pointermove',1,100,70)
  pointer('pointermove',2,300,70)
  draw()
  assert.deepEqual(calls,[['pan',.05,-.1]])
})

test('lifting before redraw finishes a quick pinch once and never taps the remaining finger',t=>{
  const {pointer,draw,calls}=setup(t)
  pointer('pointerdown',1,140,120)
  pointer('pointerdown',2,340,120)
  pointer('pointermove',1,190,120)
  pointer('pointermove',2,290,120)
  pointer('pointerup',2,290,120)
  pointer('lostpointercapture',2,290,120)
  pointer('pointerup',1,190,120)
  draw()
  assert.deepEqual(calls,[['stop'],['stop'],['zoom',.5,{x:0,y:0}]])
})

test('cancellation, lost capture and blur discard pending gestures without stray taps',t=>{
  const {pointer,blur,draw,calls}=setup(t)
  for(const reason of ['pointercancel','lostpointercapture','blur']){
    pointer('pointerdown',1,140,120)
    pointer('pointerdown',2,340,120)
    pointer('pointermove',2,380,120)
    if(reason==='blur')blur()
    else pointer(reason,2,380,120)
    pointer('pointerup',2,380,120)
    pointer('pointerup',1,140,120)
    draw()
    assert.deepEqual(calls.splice(0),[['stop'],['stop']])
  }
  pointer('pointerdown',2,340,120) // the primary touch started outside
  pointer('pointerup',2,340,120)
  pointer('pointerdown',1,240,120)
  pointer('pointerup',1,240,120)
  assert.deepEqual(calls,[['stop'],['stop'],['tap',{x:0,y:0}]])
})

test('wheel bursts use the latest canvas target, respect line and page units and bound each frame',t=>{
  const {wheel,draw,calls}=setup(t)
  assert.ok(wheel(-100,{clientX:140}))
  assert.ok(wheel(-100))
  draw()
  assert.deepEqual(calls.splice(0),[['stop'],['zoom',Math.exp(.4),{x:.25,y:.25}]])
  for(let i=0;i<8;i++)wheel(1,{deltaMode:2})
  draw()
  assert.deepEqual(calls.splice(0),[['stop'],['zoom',Math.exp(-.5),{x:.25,y:.25}]])
  wheel(-3,{deltaMode:1})
  draw()
  assert.deepEqual(calls,[['stop'],['zoom',Math.exp(.096),{x:.25,y:.25}]])
})

test('trackpad pinch zooms the scene and keyboard zoom stays with the browser',t=>{
  const {wheel,key,draw,calls}=setup(t)
  const ctrl={ctrlKey:true}
  assert.equal(key('keydown'),false)
  assert.equal(wheel(-5,ctrl),false)
  assert.equal(key('keyup'),false)
  assert.equal(wheel(-120,ctrl),false)
  assert.equal(wheel(3,{...ctrl,deltaMode:1}),false)
  assert.equal(wheel(-5,{metaKey:true}),false)
  assert.ok(wheel(-5,ctrl))
  assert.ok(wheel(-5,ctrl))
  draw()
  assert.deepEqual(calls,[['stop'],['zoom',Math.exp(.1),{x:.25,y:.25}]])
})

test('leaving the scene cancels pending wheel zoom and detaches input',t=>{
  const {wheel,pointer,draw,release,calls}=setup(t)
  wheel(-100)
  release()
  assert.equal(wheel(-100),false)
  pointer('pointerdown',1,140,70)
  draw()
  assert.deepEqual(calls,[['stop']])
})
