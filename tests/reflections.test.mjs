import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { lake } from '../scene/water.ts'

function setup(t){
  const scene=new T.Scene()
  const water=lake(scene,[])
  const camera=new T.PerspectiveCamera(36,1.65,.045,320)
  camera.position.set(24,19,66)
  camera.lookAt(10,9,-4)
  const strokes=scene.getObjectByName('Lake Tana · wakes, reflections and sun glitter').geometry
  t.after(()=>scene.traverse(o=>{
    if(o.isMesh){o.geometry.dispose();o.material.dispose()}
  }))
  function draw(year,light='night',seconds=1,view=camera){
    water.update(light,year)
    water.animate(seconds)
    view.updateMatrixWorld()
    water.surface(view)
    const count=strokes.drawRange.count
    assert.ok(count<=strokes.index.count)
    const {position,color}=strokes.attributes
    // Each tapered mark uses twelve indices and six 3D vertices.
    const end=count/12*18
    assert.ok(position.array.subarray(end).every(v=>v===0))
    return {xyz:position.array.slice(0,end),rgb:color.array.slice(0,end)}
  }
  return {draw,camera}
}

test('city reflections appear with the shoreline, bridge and skyline, and disappear on rewind',t=>{
  const {draw}=setup(t)
  const early=draw(2016)
  assert.ok(draw(2023).xyz.length>early.xyz.length)
  assert.ok(draw(2033).xyz.length>draw(2032).xyz.length)
  assert.ok(draw(2050).xyz.length>draw(2033).xyz.length)
  assert.deepEqual(draw(),early)
})

test('glints shift with the camera and sparkle over time with distinct day, dusk and night colors',t=>{
  const {draw,camera}=setup(t)
  function city(light,seconds=1){
    const offset=draw(2016,light,seconds).xyz.length
    const {xyz,rgb}=draw(2050,light,seconds)
    return {xyz:xyz.slice(offset),rgb:rgb.slice(offset)}
  }
  const first=city('night')
  const second=city('night',2)
  assert.notDeepEqual(first.xyz,second.xyz)
  assert.notDeepEqual(first.rgb,second.rgb)
  assert.deepEqual(city('night'),first)
  const dusk=city('dusk')
  assert.notDeepEqual(dusk.rgb,first.rgb)
  assert.notDeepEqual(dusk.rgb,city('day').rgb)
  camera.position.x-=15
  camera.lookAt(10,9,-4)
  assert.notDeepEqual(city('night').xyz,first.xyz)
})

test('lake-level perspective and orthographic views keep the reflection buffer finite',t=>{
  const {draw,camera}=setup(t)
  for(const view of [camera,new T.OrthographicCamera(-5,5,4,-4,.1,300)]){
    view.position.set(15,.085,22)
    view.lookAt(15,.085,0)
    const {xyz,rgb}=draw(2050,'night',18,view)
    assert.ok(xyz.every(Number.isFinite))
    assert.ok(rgb.every(c=>Number.isFinite(c)&&c>=0&&c<=1))
  }
})
