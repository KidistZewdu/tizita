import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { SoftwareView } from '../scene/cpu.ts'
import { church } from '../scene/church.ts'
import { market,sailboat,ferry,tankwa } from '../scene/boats.ts'

function surface() {
  const ctx={createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}), putImageData(frame){this.pixels=frame.data}}
  const canvas={getContext:()=>ctx}
  ctx.canvas=canvas
  const view=new SoftwareView(canvas)
  view.resize(90,90,1)
  return {ctx,canvas,view}
}
test('the software renderer resolves depth independently of draw order',()=>{
  const {ctx,canvas,view}=surface()
  const scene=new THREE.Scene()
  const camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,20)
  camera.position.z=6
  for (const [color,z] of [[0xff0000,1],[0x00ff00,0]]){
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color}))
    plane.position.z=z
    scene.add(plane)
  }
  const atCenter=()=>Array.from(ctx.pixels.slice((canvas.width/2*canvas.height+canvas.width/2)*4).slice(0,4))
  view.render(scene,camera)
  assert.deepEqual(atCenter(),[255,0,0,255])
  assert.equal(ctx.pixels[3],0)
  scene.children[0].visible=false
  view.render(scene,camera)
  assert.deepEqual(atCenter(),[0,255,0,255])
  view.dispose()
})
test('each original landmark has finite geometry and visible software-rendered pixels',()=>{
  const {ctx,view}=surface()
  const scene=new THREE.Scene()
  const camera=new THREE.OrthographicCamera(-5,5,5,-5,.1,80)
  camera.position.set(4,7,12)
  camera.lookAt(0,1.5,0)
  const sun=new THREE.DirectionalLight(0xffffff,2)
  sun.position.set(10,14,11)
  scene.add(sun,new THREE.HemisphereLight())
  for(const place of [church,market,sailboat,ferry,tankwa]){
    const model=place()
    model.traverse(o=>{if(o.isMesh) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))})
    scene.add(model)
    view.render(scene,camera)
    const visible=ctx.pixels.filter((n,i)=>i%4===3&&n===255)
    assert.ok(visible.length>80,place.name)
    scene.remove(model)
  }
  view.dispose()
})
