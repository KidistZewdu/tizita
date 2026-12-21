import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { SoftwareView } from '../scene/cpu.ts'
import { lake } from '../scene/water.ts'

function setup(t){
  const ctx={
    canvas:{},
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:frame=>{ctx.pixels=frame.data}
  }
  const view=new SoftwareView({getContext:()=>ctx})
  view.resize(80,80,1)
  t.after(()=>view.dispose())
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(90,1,1,10)
  function draw(){
    view.render(scene,camera)
    return ctx.pixels.slice()
  }
  function pixel(x=80,y=80){
    const start=4*(y*160+x)
    return Array.from(ctx.pixels.subarray(start,start+4))
  }
  return {scene,camera,view,draw,pixel}
}

function triangle(points,color=0xff0000){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  return new T.Mesh(geometry,new T.MeshBasicMaterial({color,side:T.DoubleSide}))
}

test('the nearer fragment wins by reciprocal depth even across a sloping face',t=>{
  const {scene,draw,pixel}=setup(t)
  // At the center this triangle has depth ~3.4. Linear interpolation of
  // the original distances would wrongly place it behind the green surface.
  const slope=triangle([[-1,-1,-1.25],[6.4,-6.4,-8],[0,6.4,-8]])
  const back=triangle([[-4,-4,-5],[4,-4,-5],[0,4,-5]],0x00ff00)
  scene.add(slope,back)
  draw()
  assert.deepEqual(pixel(),[255,0,0,255])
  assert.deepEqual(pixel(101,80),[0,255,0,255])
  scene.children.reverse()
  draw()
  assert.deepEqual(pixel(),[255,0,0,255])
  assert.deepEqual(pixel(101,80),[0,255,0,255])
})

test('a triangle through the eye clips to the same silhouette as its visible trapezoid',t=>{
  const {scene,draw,pixel}=setup(t)
  const a=[0,1,1],b=[-1,-1,-3],c=[1,-1,-3]
  const left=[-.5,0,-1],right=[.5,0,-1]
  scene.add(triangle([a,b,c]))
  const clipped=draw()
  assert.deepEqual(pixel(80,91),[255,0,0,255])
  assert.deepEqual(pixel(80,73),[0,0,0,0])
  scene.clear()
  scene.add(triangle([left,b,c]),triangle([left,c,right]))
  assert.ok(Buffer.from(clipped).equals(Buffer.from(draw())))
})

test('outside and rear faces are rejected, crossing faces stop at the frame and far plane',t=>{
  const {scene,draw,pixel}=setup(t)
  for(const depth of [-1,.25,13]){
    scene.add(triangle([[-8,-8,-depth],[8,-8,-depth],[0,8,-depth]]))
  }
  scene.add(triangle([[5,-1,-2],[8,1,-3],[11,0,-5]]))
  assert.ok(draw().every(value=>value===0))
  scene.add(triangle([[-30,-4,-4],[30,-4,-4],[0,16,-16]]))
  draw()
  assert.deepEqual(pixel(0,135),[255,0,0,255])
  assert.deepEqual(pixel(159,135),[255,0,0,255])
  assert.deepEqual(pixel(80,5),[0,0,0,0])
})

test('perspective fog mixes opaque colours, with an exemption for the sun and moon',t=>{
  const {scene,draw,pixel,view}=setup(t)
  scene.fog=new T.Fog(0x0000ff,2,6)
  const face=triangle([[-6,-6,-4],[6,-6,-4],[0,6,-4]])
  scene.add(face)
  draw()
  assert.deepEqual(pixel(),[128,0,128,255])
  view.render(scene,new T.OrthographicCamera(-2,2,2,-2,1,10))
  assert.deepEqual(pixel(),[255,0,0,128])
  face.position.z=-4
  draw()
  assert.deepEqual(pixel(),[0,0,255,255])
  face.material.fog=false
  draw()
  assert.deepEqual(pixel(),[255,0,0,255])
})

test('shadow lookup recovers world position from perspective pixels as the camera moves',t=>{
  const {scene,camera,draw,pixel}=setup(t)
  const wall=new T.Mesh(new T.PlaneGeometry(12,10),new T.MeshLambertMaterial())
  wall.position.z=-6
  wall.receiveShadow=true
  const block=new T.Mesh(new T.BoxGeometry(.7,.7,.2),new T.MeshLambertMaterial())
  block.position.set(-1.5,0,-4)
  block.castShadow=true
  const sun=new T.DirectionalLight(0xffffff,3)
  sun.position.set(-1,0,1)
  scene.add(wall,block,sun,new T.HemisphereLight(0xffffff,0xffffff,.2))
  for(const x of [0,3]){
    camera.position.x=x
    camera.lookAt(0,0,-6)
    draw()
    function lightAt(u){
      const p=new T.Vector3(u,0,-6).project(camera)
      return pixel(Math.floor(80*(1+p.x)),80)[0]
    }
    assert.ok(lightAt(.5)<90)
    assert.ok(lightAt(1.6)>190)
  }
  // Larger fixed meshes use a cached shadow map. Moving the caster or
  // changing the sun should invalidate it even if the camera stays still.
  block.geometry=new T.BoxGeometry(.7,.7,.2,16,16,16).toNonIndexed()
  const darkPixel=Math.floor(80*(1+new T.Vector3(.5,0,-6).project(camera).x))
  draw()
  draw()
  assert.ok(pixel(darkPixel)[0]<90)
  block.position.x=-3.5
  draw()
  assert.ok(pixel(darkPixel)[0]>190)
  block.position.x=-1.5
  draw()
  assert.ok(pixel(darkPixel)[0]<90)
  sun.position.set(0,0,1)
  draw()
  assert.ok(pixel(darkPixel)[0]>190)
})

test('lake glints and reflected boats remain finite across the horizon',()=>{
  const scene=new T.Scene(),boat=new T.Mesh()
  boat.position.set(2,.07,-8)
  const water=lake(scene,[boat])
  const camera=new T.PerspectiveCamera(60,1.6,.1,200)
  camera.position.set(.2,3,5)
  for(const pitch of [-.4,0,.1]){
    camera.rotation.x=pitch
    camera.updateMatrixWorld()
    water.animate(2)
    water.surface(camera)
    const strokes=scene.children.find(m=>m.geometry.index)
    assert.ok(strokes.geometry.attributes.position.array.every(Number.isFinite))
    assert.ok(strokes.geometry.drawRange.count>0)
  }
})
