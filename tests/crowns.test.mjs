import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { crowns } from '../scene/crowns.ts'
import { destination } from '../scene/places.ts'
import { hitTest } from '../scene/navigation.ts'

function fixture(t){
  const scene=new T.Scene()
  const district=crowns(scene)
  t.after(()=>scene.traverse(o=>{
    if(o.isMesh){o.geometry.dispose();o.material.dispose()}
  }))
  function draw(year,light='day',time=0){
    district.update(year,light)
    district.animate(time)
    scene.updateMatrixWorld(true)
    const meshes=[]
    scene.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
    return meshes
  }
  return {scene,draw}
}

test('the towers grow at different dates, rewind, and reuse their geometry',t=>{
  const {scene,draw}=fixture(t)
  assert.equal(draw(2016).length,0)
  const at2026=draw(2026).length
  assert.ok(at2026>0)
  assert.ok(draw(2035).length>at2026)
  const spire=scene.getObjectByName('Lakeside spire')
  const height=()=>new T.Box3().setFromObject(spire).max.y
  const halfway=height()
  assert.ok(halfway>8&&halfway<18)
  const completed=draw(2048).map(o=>o.geometry)
  assert.ok(Math.abs(height()-29.5)<.002)
  assert.equal(draw(1950,'night').length,0)
  const latest=draw(2050,'dusk',13)
  assert.equal(latest.length,completed.length)
  latest.forEach((mesh,i)=>assert.equal(mesh.geometry,completed[i]))
  assert.ok(latest.length<=12)
  assert.ok(latest.reduce((n,m)=>n+m.geometry.attributes.position.count/3,0)<45000)
})

test('each footprint stays on its site and the solar room opens from the towers and bridge',t=>{
  const {scene,draw}=fixture(t)
  draw(2050,'night')
  const camera=new T.PerspectiveCamera(40,1,.05,100)
  for(const [x,z,radius,peak] of [[-1,-21,1.72,14.27],[3,-21,1.72,17],[9,-24.5,3.15,29.5],[18.5,-21.5,2.25,21.04],[1,-21,1.31,11.01]]){
    const building=scene.children.find(o=>o.position.x===x&&o.position.z===z)
    const bounds=new T.Box3().setFromObject(building)
    if(x!==1)assert.ok(Math.abs(bounds.min.y-.84)<.0001)
    assert.ok(Math.abs(bounds.max.y-peak)<.02)
    const p=new T.Vector3()
    building.traverse(o=>{
      if(!o.isMesh)return
      const pos=o.geometry.attributes.position
      let outer=0
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld)
        outer=Math.max(outer,Math.hypot(p.x-x,p.z-z))
      }
      assert.ok(outer<=radius,building.name)
      assert.equal(o.userData.entry.kind,'solar')
    })
    camera.position.set(x,x===1?10.45:7,z+35)
    camera.updateMatrixWorld()
    const hit=hitTest(scene,camera,{x:0,y:0})
    assert.ok(hit)
    assert.deepEqual(destination(hit,2050),{kind:'solar',year:2050,levels:1,seed:0,floor:0})
  }
})

test('distinct dusk and night light patterns change in place, and the beacon pulses',t=>{
  const {scene,draw}=fixture(t)
  draw(2050)
  const color=scene.getObjectByName('Lakeside spire · glass').geometry.attributes.color
  const day=color.array.slice()
  draw(2050,'dusk')
  const dusk=color.array.slice()
  draw(2050,'night')
  const night=color.array.slice()
  assert.ok(dusk.some((v,i)=>v!==day[i]))
  assert.ok(night.some((v,i)=>v!==dusk[i]))
  const beacon=scene.getObjectByName('Crown beacon')
  const brightness=beacon.material.color.r
  draw(2050,'night',.9)
  assert.notEqual(beacon.material.color.r,brightness)
  draw(2050)
  assert.deepEqual(color.array,day)
})
