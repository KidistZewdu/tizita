import {isDeepStrictEqual} from 'node:util'
import test from 'node:test'
import assert from 'node:assert/strict'
import {exhibitScene,createExhibit} from '../scene/exhibit.ts'
import {clothing} from '../scene/textiles.ts'
import {bake} from '../scene/shapes.ts'

test('each garment has finite geometry and a lighter version for the street',()=>{
  for(let i=0;i<3;i++){
    const sizes=[]
    for(const detail of [false,true]){
      const mesh=bake(clothing(i,detail),'Garment')
      const {position,normal,color}=mesh.geometry.attributes
      for(const attr of [position,normal,color])assert.ok(attr.array.every(Number.isFinite))
      assert.ok(position.count>0)
      assert.equal(position.count,color.count)
      mesh.geometry.computeBoundingBox()
      const {min,max}=mesh.geometry.boundingBox
      assert.ok(min.y>=0 && max.y<1.61)
      sizes.push(position.count)
      mesh.geometry.dispose();mesh.material.dispose()
    }
    assert.ok(sizes[0]<sizes[1]/3)
  }
})

test('a single garment stays framed on rotation for portrait and wide panels',()=>{
  const exhibit=exhibitScene()
  const views=exhibit.scene.children.filter(mesh=>mesh.name.startsWith('Textile '))
  for(const aspect of [.58,.89,1.8])for(const angle of [0,1.5,Math.PI]){
    for(let i=0;i<3;i++){
      exhibit.pose(i,angle,aspect)
      assert.ok(views.every((mesh,j)=>mesh.visible===(j===i)))
      assert.equal(views[i].rotation.y,angle)
      const {camera}=exhibit
      assert.ok(camera.right>.51 && camera.top>.82)
    }
  }
  exhibit.dispose()
})

function renderedExhibit(t){
  const listeners={},jobs=new Map()
  let released=false,draw=0,pixels,magnification=1
  const ctx={canvas:{},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:f=>{pixels=f.data.slice()}}
  const canvas={getContext:()=>ctx,addEventListener:(k,l)=>listeners[k]=l,removeEventListener:k=>delete listeners[k],setPointerCapture:()=>{},
    getBoundingClientRect:()=>({left:10,top:15,width:115,height:180})}
  const globals=['window','ResizeObserver','requestAnimationFrame','cancelAnimationFrame']
  t.after(()=>{for(const k of globals)delete globalThis[k]})
  globalThis.window={devicePixelRatio:1}
  globalThis.ResizeObserver=class {
    constructor(cb){this.cb=cb}
    observe(){this.cb([{contentRect:{width:115,height:180}}])}
    disconnect(){released=true}
  }
  globalThis.requestAnimationFrame=fn=>{jobs.set(++draw,fn);return draw}
  globalThis.cancelAnimationFrame=id=>jobs.delete(id)
  function snapshot(){
    assert.equal(jobs.size,1)
    jobs.get(draw)()
    jobs.clear()
    return pixels
  }
  function key(key,shiftKey=false){
    let prevented=false
    listeners.keydown({key,shiftKey,preventDefault(){prevented=true}})
    assert.ok(prevented)
  }
  function point(action,pointerId,clientX,clientY,shiftKey=false){
    listeners['pointer'+action]({pointerId,clientX,clientY,shiftKey,button:0})
  }
  const view=createExhibit(canvas,0,value=>{magnification=value})
  t.after(()=>{
    assert.equal(jobs.size,0)
    assert.equal(Object.keys(listeners).length,0)
    assert.ok(released)
  })
  return {listeners,jobs,view,snapshot,point,key,scale:()=>magnification}
}

test('drag, rotation buttons, arrow keys, look changes and cleanup work with the software renderer',t=>{
  const {view,snapshot,listeners,point,key}=renderedExhibit(t)
  const initial=snapshot()
  assert.ok(initial.filter((x,i)=>i%4===3&&x===255).length>1000)
  point('down',1,18,50)
  point('move',1,72,50)
  listeners.lostpointercapture({pointerId:1})
  assert.ok(!isDeepStrictEqual(initial,snapshot()))
  key('Home')
  assert.ok(isDeepStrictEqual(initial,snapshot()))
  view.rotate(.45)
  assert.ok(!isDeepStrictEqual(initial,snapshot()))
  view.select(1)
  const netela=snapshot()
  assert.ok(!isDeepStrictEqual(initial,netela))
  view.select(2)
  assert.ok(!isDeepStrictEqual(netela,snapshot()))
  view.rotate(-.45)
  view.dispose()
})

test('zoom stays bounded, vertical drags and keys reach both ends, reset and garment changes restore framing',t=>{
  const {view,snapshot,point,key,scale}=renderedExhibit(t)
  const initial=snapshot()
  key('+')
  assert.ok(!isDeepStrictEqual(initial,snapshot()))
  assert.equal(scale(),1.4)
  key('-')
  assert.ok(isDeepStrictEqual(initial,snapshot()))
  view.zoom(20)
  const close=snapshot()
  assert.equal(scale(),4)
  key('ArrowDown')
  assert.ok(!isDeepStrictEqual(close,snapshot()))
  key('ArrowUp')
  assert.ok(isDeepStrictEqual(close,snapshot()))
  point('down',1,40,100)
  point('move',1,40,1000)
  const neck=snapshot()
  point('move',1,40,1200)
  assert.ok(isDeepStrictEqual(neck,snapshot()))
  point('move',1,40,-900)
  const hem=snapshot()
  assert.ok(!isDeepStrictEqual(hem,neck))
  assert.ok(hem.some((value,i)=>i%4===3&&value))
  point('up',1)
  view.reset()
  assert.ok(isDeepStrictEqual(initial,snapshot()))
  view.zoom(2)
  key('ArrowRight',true)
  const side=snapshot()
  key('ArrowLeft',true)
  assert.ok(!isDeepStrictEqual(side,snapshot()))
  view.select(1)
  snapshot()
  assert.equal(scale(),1)
  view.select(0)
  assert.ok(isDeepStrictEqual(initial,snapshot()))
  view.dispose()
})

test('wheel and pinch zoom around the same detail and cancellation ends the gesture',t=>{
  const {view,listeners,jobs,snapshot,point,key,scale}=renderedExhibit(t)
  const initial=snapshot()
  let prevented=false
  // Off-centre midpoint (67.5, 140), relative to the canvas (57.5, 125).
  listeners.wheel({clientX:67.5,clientY:140,deltaY:-Math.log(2)/.0025,deltaMode:0,preventDefault(){prevented=true}})
  const wheel=snapshot()
  assert.ok(prevented)
  assert.equal(scale(),2)
  key('0')
  view.zoom(2)
  assert.ok(!isDeepStrictEqual(wheel,snapshot()))
  view.reset()
  point('down',1,47.5,140)
  point('down',2,87.5,140)
  point('move',1,27.5,140)
  point('move',2,107.5,140)
  assert.ok(isDeepStrictEqual(wheel,snapshot()))
  assert.equal(scale(),2)
  point('cancel',2)
  point('move',1,27.5,170)
  assert.ok(!isDeepStrictEqual(wheel,snapshot()))
  point('up',1)
  point('move',1,20,70)
  assert.equal(jobs.size,0)
  view.zoom(.001)
  assert.ok(isDeepStrictEqual(initial,snapshot()))
  assert.equal(scale(),1)
  view.dispose()
})

test('tapping the garment zooms twice, returns to the full view and ignores cancelled taps',t=>{
  const {view,jobs,snapshot,point,scale}=renderedExhibit(t)
  const first=snapshot()
  point('down',1,56,90)
  point('cancel',1,56,90)
  point('up',1,56,90)
  assert.equal(jobs.size,0)
  for(const expected of [2,4,1]){
    point('down',1,56,90)
    point('up',1,56,90)
    const current=snapshot()
    assert.equal(scale(),expected)
    assert.equal(isDeepStrictEqual(first,current),expected===1)
  }
  view.dispose()
})
