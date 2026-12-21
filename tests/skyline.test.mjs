import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { waterfront } from '../scene/cinema.ts'
import { cityShot, firstYear,lastYear,pilotPose,pilot } from '../scene/skyline.ts'

test('the annual camera reveals the towers while holding the shore in frame',t=>{
  const stage=waterfront()
  t.after(()=>stage.dispose())
  assert.equal(firstYear,2016)
  assert.equal(lastYear,2050)
  for(const aspect of [.48,.85,1.4,1.77,2.3]){
    let last=0
    for(let year=firstYear;year<=lastYear;year++){
      const p=cityShot(aspect,year)
      assert.ok(p.distance>=last&&(!last||p.distance-last<3))
      last=p.distance
    }
    stage.dress(firstYear,'compact',46,'dusk')
    stage.pose(cityShot(aspect,firstYear),aspect,0)
    const temple=new T.Vector3(0,3.5,-3.13).project(stage.camera)
    assert.ok(Math.abs(temple.x)<.95&&Math.abs(temple.y)<.95)
    assert.equal(stage.scene.getObjectByName('Lakeside spire').visible,false)
    stage.dress(lastYear,'compact',46,'dusk')
    stage.pose(cityShot(aspect,lastYear),aspect,0)
    assert.equal(stage.scene.getObjectByName('Lakeside spire').visible,true)
    for(const [x,y,z] of [[9,29.5,-24.5],[18.5,20,-21.5],[14,.3,20]]){
      const p=new T.Vector3(x,y,z).project(stage.camera)
      assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<.94&&p.z>0&&p.z<1,aspect+' '+p.toArray())
    }
    const haze=stage.scene.fog.near
    stage.pose(pilotPose(cityShot(aspect,lastYear)),aspect,0)
    assert.ok(Math.abs(stage.scene.fog.near-haze)<2,'no fog jump on takeoff')
  }
})

test('switching from orbit to free flight preserves the eye and heading',()=>{
  function eye(p){
    return new T.Vector3().setFromSphericalCoords(p.distance,Math.PI/2-p.angle,p.yaw).add(p)
  }
  for(const year of [2016,2026,2040,2050]){
    const p=cityShot(1.67,year),q=pilotPose(p)
    assert.ok(eye(p).distanceTo(eye(q))<1e-10)
    assert.equal(p.yaw,q.yaw)
    assert.equal(p.angle,q.angle)
  }
})

test('flight has momentum, respects altitude limits and brakes on blur',()=>{
  const control=pilot(),p={...pilotPose(cityShot(1.7,2050)),yaw:0}
  const start=p.z
  control.held.add('w')
  for(let i=0;i<32;i++)control.drive(p,1/32)
  assert.ok(p.z<start-7)
  control.held.clear()
  const coast=p.z
  assert.ok(control.drive(p,.08))
  assert.ok(p.z<coast)
  control.brake()
  const stop=p.z
  assert.equal(control.drive(p,.1),false)
  assert.equal(p.z,stop)
  for(const key of ['q','e']){
    control.held.clear()
    control.held.add(key)
    for(let i=0;i<120;i++)control.drive(p,.1)
    assert.equal(p.y,key==='q'?2.25:49)
  }
})

test('pausing or seeking to a year settles all district buildings immediately',t=>{
  const stage=waterfront()
  t.after(()=>stage.dispose())
  const p=cityShot(1.77,2050)
  function capture(year,playing,time){
    stage.dress(year,'compact',46,'dusk',playing)
    stage.pose(p,1.77,time)
    const scales=[]
    stage.scene.traverseVisible(o=>{if(o.userData.entry?.kind==='solar')scales.push(o.scale.y)})
    return scales
  }
  const final=capture(2050,false,0)
  capture(2049,true,1)
  const growing=capture(2050,true,1.04)
  assert.notDeepEqual(growing,final)
  assert.deepEqual(capture(2050,false,1.04),final)
  capture(2016,false,2)
  assert.deepEqual(capture(2050,false,2),final)
})
