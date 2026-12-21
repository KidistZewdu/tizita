import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { comparePlans } from '../lib/model.ts'
import { makeWorld } from '../scene/world.ts'
import { SoftwareView } from '../scene/cpu.ts'

test('the 46-floor comparison and six-storey constraint use the same land budget',()=>{
  for (const [demand,open] of [[46,12],[84,12],[85,11],[120,6]]){
    const {up,out,difference}=comparePlans(demand)
    assert.equal(up.area, (60+demand)*72)
    assert.equal(up.area,out.area)
    assert.equal(up.open,open)
    assert.equal(out.open,0)
    assert.equal(difference,open*72)
  }
  assert.equal(comparePlans(1).difference,72)
})

test('both sides of a comparison survive light, year and demand changes in software',()=>{
  const scene=new T.Scene()
  const world=makeWorld(scene)
  const sun=new T.DirectionalLight(0xffeedd,3)
  sun.position.set(-18,27,14)
  scene.add(sun,new T.HemisphereLight(0xfff9ee,0xe2d3cc,2))
  const camera=new T.OrthographicCamera(-21,21,11,-11,.1,165)
  camera.position.set(8,41,50)
  camera.lookAt(3.8,2.65,-1.6)
  camera.updateMatrixWorld()
  let pixels
  const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:frame=>{pixels=new Uint32Array(frame.data.buffer).slice()}}
  ctx.canvas={getContext:()=>ctx}
  const view=new SoftwareView(ctx.canvas)
  view.resize(180,100,1)
  function draw(year,pattern,demand,light){
    world.update(year,pattern,demand,light)
    world.animate(0)
    world.surface(camera)
    const homes=scene.children.filter(o=>o.name==='Modeled building sites')
    assert.ok(homes.length<=2)
    assert.equal(homes.filter(o=>o.visible).length,1)
    const lanterns=scene.children.filter(o=>o.name==='Lanterns and windows'&&o.visible)
    assert.equal(lanterns.length,Number(light!=='day'))
    const bus=scene.getObjectByName('Blue and white minibus')
    assert.equal(bus.visible,year>=1980)
    view.render(scene,camera)
    assert.ok(pixels.some(c=>c!==0))
    return pixels
  }
  const differs=(a,b)=>a.reduce((n,x,i)=>n+Number(x!==b[i]),0)>a.length*.01
  const past=draw(1950,'compact',36,'day')
  assert.ok(differs(past,draw(2026,'compact',36,'day')))
  const up=draw(2050,'compact',46,'dusk')
  assert.ok(differs(up,draw(2050,'spread',46,'dusk')))
  assert.deepEqual(up,draw(2050,'compact',46,'dusk'))
  draw(2050,'compact',120,'night')
  assert.deepEqual(past,draw(1950,'compact',36,'day'))
  view.dispose()
})

test('moving boats, walkers and transit update their positions and reflection geometry',()=>{
  const scene=new T.Scene(), world=makeWorld(scene)
  const camera=new T.OrthographicCamera(-21,21,11,-11,.1,165)
  camera.position.set(8,41,50)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  world.update(2026,'compact',36,'night')
  const moving=['Walk to the market','Blue and white minibus','Three-wheel taxi','Boat 0'].map(name=>scene.getObjectByName(name))
  const ripples=scene.getObjectByName('Lake Tana · wakes, reflections and sun glitter').geometry
  world.animate(0)
  world.surface(camera)
  const initial=moving.map(o=>o.position.clone()),water=ripples.attributes.position.array.slice()
  world.animate(3)
  world.surface(camera)
  moving.forEach((o,i)=>assert.ok(o.visible&&o.position.distanceTo(initial[i])>.01))
  assert.ok(ripples.attributes.position.array.every(Number.isFinite))
  assert.ok(ripples.attributes.position.array.some((x,i)=>x!==water[i]))
  assert.ok(ripples.drawRange.count<=ripples.index.count)
})
