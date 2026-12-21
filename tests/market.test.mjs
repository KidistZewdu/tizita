import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { marketScene,createMarketView,duration } from '../scene/marketStory.ts'
import { bindNavigation,pick,zoomShift } from '../scene/navigation.ts'

test('a single orange transfers continuously between the two palms, including a reverse seek',()=>{
  const stage=marketScene()
  const {shopper,seller,gift,basket}=stage.people
  const position=(m)=>m.getWorldPosition(new T.Vector3())
  let previous=null
  const snapshots=[]
  for(let n=0;n<=duration*24;n++){
    const t=n/24
    stage.pose(t,1.35)
    const p=position(gift)
    const a=p.distanceTo(position(seller.right.hand)),b=p.distanceTo(position(shopper.left.hand))
    assert.ok(Math.min(a,b)<.148,'fruit is held at '+t)
    if(t<5.9)assert.ok(a<.11)
    if(t>6.56)assert.ok(b<.11)
    assert.ok(p.distanceTo(position(basket))>.19)
    if(previous)assert.ok(previous.distanceTo(p)<.09,'continuous motion at '+t)
    previous=p;snapshots.push(p)
    for(const who of [shopper,seller]){
      const face=position(who.head).project(stage.camera)
      assert.ok(Math.abs(face.x)<.95&&Math.abs(face.y)<.95,'visible at '+t)
    }
  }
  for(const i of [266,0,144,112,200,44]){
    stage.pose(i/24,1.72)
    assert.ok(position(gift).distanceTo(snapshots[i])<1e-6)
  }
  stage.dispose()
})

test('pick hits the nearest visible surface, and zoom keeps an off-centre point fixed',()=>{
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,2,-2,.1,30)
  camera.position.z=8
  camera.updateMatrixWorld()
  for(const z of [0,1,2]){
    const layer=new T.Group(),box=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial())
    box.position.set(2,-1,z);layer.add(box);layer.visible=z<2
    scene.add(layer)
  }
  scene.updateMatrixWorld()
  const p={x:.25,y:-.25}
  const hit=pick(scene,camera,p)
  assert.ok(hit.distanceTo(new T.Vector3(2,-1,1.5))<.0001)
  assert.equal(pick(scene,camera,{x:0,y:0}),undefined)
  const offset=zoomShift(1,4,p)
  camera.position.x+=offset.x*8;camera.position.y+=offset.y*4
  camera.zoom=4;camera.updateProjectionMatrix();camera.updateMatrixWorld()
  assert.ok(pick(scene,camera,p).distanceTo(hit)<.0001)
})

function surface(){
  const listeners={}
  const ctx={canvas:{},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(f){this.data=f.data.slice()}}
  const canvas={clientWidth:180,clientHeight:105,getContext:k=>k==='2d'?ctx:null,
    getBoundingClientRect:()=>({left:10,top:5,width:180,height:105}),
    addEventListener:(k,cb)=>listeners[k]=cb,removeEventListener:k=>delete listeners[k],setPointerCapture(){}}
  function send(type,x,y,id=1,extra={}){
    listeners[type]({button:0,pointerId:id,clientX:x,clientY:y,...extra})
  }
  return {ctx,canvas,send,listeners}
}

test('a tap, drag, pinch and cancelled gesture cannot trigger each other',()=>{
  const {canvas,send,listeners}=surface()
  const events=[]
  const dispose=bindNavigation(canvas,{
    stop(){},tap:p=>events.push(['tap',p]),rotate:(x,y)=>events.push(['rotate',x,y]),
    zoom:f=>events.push(['zoom',f]),pan:(x,y)=>events.push(['pan',x,y])
  })
  send('pointerdown',100,57.5);send('pointerup',101,58)
  send('pointerdown',40,40);send('pointermove',50,40);send('pointerup',50,40)
  send('pointerdown',40,40);send('pointerdown',80,40,2);send('pointermove',120,40,2)
  send('pointerup',120,40,2);send('pointerup',40,40)
  send('pointerdown',70,90);send('pointercancel',70,90);send('pointerup',70,90)
  assert.deepEqual(events,[['tap',{x:0,y:0}],['rotate',10,0],['zoom',2],['pan',20/180,0]])
  dispose()
  assert.deepEqual(Object.keys(listeners),[])
})

test('market respects reduced motion and supports inspect, pan, reset, replay and cleanup',t=>{
  const {canvas,send,listeners,ctx}=surface()
  let draw=null,elapsed=0,playing=true,disconnected=false
  const media={matches:true,addEventListener(){},removeEventListener(){}}
  globalThis.window={devicePixelRatio:1,matchMedia:()=>media}
  globalThis.document={hidden:false,addEventListener(){},removeEventListener(){}}
  globalThis.requestAnimationFrame=cb=>{draw=cb;return 1}
  globalThis.cancelAnimationFrame=()=>{draw=null}
  globalThis.ResizeObserver=class {
    constructor(cb){this.cb=cb}
    observe(){this.cb([{contentRect:{width:180,height:105}}])}
    disconnect(){disconnected=true}
  }
  t.after(()=>{for(const name of ['window','document','requestAnimationFrame','cancelAnimationFrame','ResizeObserver'])delete globalThis[name]})
  function tick(ms){
    const fn=draw;draw=null;fn(ms)
    return ctx.data
  }
  const view=createMarketView(canvas,(t,p)=>{elapsed=t;playing=p})
  const original=tick(0)
  assert.equal(playing,false)
  assert.equal(draw,null)
  send('pointerdown',80,50);send('pointerup',80,50)
  const detail=tick(1)
  assert.notDeepEqual(original,detail)
  send('pointerdown',80,50);send('pointermove',105,60);send('pointerup',105,60)
  assert.notDeepEqual(detail,tick(2))
  view.reset()
  assert.deepEqual(original,tick(3))
  view.seek(duration);tick(4)
  view.play(true);tick(5)
  assert.equal(elapsed,0)
  tick(1005)
  assert.equal(elapsed,1)
  view.zoom(2);tick(1010)
  assert.equal(playing,false)
  view.dispose()
  assert.ok(disconnected)
  assert.equal(draw,null)
  assert.equal(Object.keys(listeners).length,0)
})
