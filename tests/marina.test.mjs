import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { marina } from '../scene/marina.ts'
import { SoftwareView } from '../scene/cpu.ts'

function setup(t){
  const scene=new T.Scene()
  const coast=marina(scene)
  t.after(()=>scene.traverse(o=>{
    if(o.isMesh){o.geometry.dispose();o.material.dispose()}
  }))
  function visible(year,light='day'){
    coast.update(year,light)
    const names=[]
    scene.traverseVisible(o=>{if(o.isMesh)names.push(o.name)})
    return names
  }
  return {scene,visible,...coast}
}

test('the quay, bridge and railway appear in stages and leave the old shore untouched on rewind',t=>{
  const {visible}=setup(t)
  assert.deepEqual(visible(2016,'night'),[])
  assert.deepEqual(visible(2023),['Palm promenade structure'])
  const crossing=visible(2036)
  assert.ok(crossing.includes('Cable-stayed crossing structure'))
  assert.equal(crossing.filter(name=>name.startsWith('Electric car')).length,9)
  assert.ok(!crossing.includes('Elevated railway structure'))
  const full=visible(2045)
  assert.equal(full.filter(name=>name.startsWith('Tram car')).length,3)
  assert.equal(full.filter(name=>name.startsWith('Motor yacht')).length,3)
  assert.deepEqual(visible(2050),full)
  assert.ok(visible(2050,'dusk').length>full.length)
  assert.deepEqual(visible(1950,'night'),[])
})

test('all geometry stays on the east bank, below the height and triangle budgets',t=>{
  const {scene,update,animate}=setup(t)
  update(2050,'night')
  let triangles=0
  scene.traverseVisible(o=>{
    if(!o.isMesh)return
    for(const attr of Object.values(o.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
    triangles+=o.geometry.attributes.position.count/3
  })
  assert.ok(triangles>0&&triangles<30000)
  for(let k=0;k<25;k++){
    animate(k*1.15)
    scene.updateMatrixWorld(true)
    const {min,max}=new T.Box3().setFromObject(scene,true)
    assert.ok(min.x>7&&max.x<39&&min.z>=6&&max.z<=21&&max.y<=7.5)
  }
})

test('cars stay on the curved deck, tram cars follow the same line and night lighting is seekable',t=>{
  const {scene,update,animate}=setup(t)
  update(2050,'night')
  const bridge=scene.getObjectByName('Cable-stayed crossing structure')
  const lights=scene.getObjectByName('Cable-stayed crossing lights')
  assert.equal(lights.userData.ignorePick,true)
  const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0)
  const train=[1,2,3].map(i=>scene.getObjectByName('Tram car '+i))
  const car=scene.getObjectByName('Electric car 0')
  const boat=scene.getObjectByName('Motor yacht 1')
  function pose(){
    return [car,boat,...train].map(o=>o.position.toArray()).concat(lights.geometry.attributes.color.array.slice())
  }
  animate(0)
  const before=pose()
  for(let i=1;i<=72;i++){
    animate(i*.42)
    scene.updateMatrixWorld(true)
    ray.set(car.position,down)
    const deck=ray.intersectObject(bridge,false)[0]
    assert.ok(deck&&deck.distance<.037,'wheels on deck at step '+i)
    for(let j=1;j<train.length;j++){
      const gap=train[j-1].position.distanceTo(train[j].position)
      assert.ok(gap>1.49&&gap<1.56)
    }
  }
  const after=pose()
  before.forEach((item,i)=>assert.notDeepEqual(after[i],item))
  animate(0)
  assert.deepEqual(pose(),before)
})

test('the software renderer draws the waterfront from the lake with working night strips',t=>{
  const {scene,update,animate}=setup(t)
  const ctx={canvas:{},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:frame=>{ctx.pixels=new Uint32Array(frame.data.buffer).slice()}}
  const screen=new SoftwareView({getContext:()=>ctx})
  t.after(()=>screen.dispose())
  screen.resize(164,96,1)
  const camera=new T.PerspectiveCamera(36,164/96,.045,180)
  camera.position.set(23,11,35)
  camera.lookAt(20,2,13)
  camera.updateMatrixWorld()
  scene.add(new T.HemisphereLight(0xfff9ea,0xbfc8d0,1.77))
  function draw(light){
    update(2050,light)
    animate(2)
    screen.render(scene,camera)
    return ctx.pixels
  }
  const day=draw('day'),night=draw('night')
  assert.ok(day.filter(Boolean).length>day.length*.07)
  assert.ok(day.filter((px,i)=>px!==night[i]).length>50)
  assert.deepEqual(draw('day'),day)
})
