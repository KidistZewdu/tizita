import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { district } from '../scene/district.ts'

function skyline(){
  const scene=new T.Scene(),city=district(scene)
  function visible(){
    const towers=[]
    scene.traverseVisible(o=>{if(o instanceof T.Mesh)towers.push(o)})
    return towers
  }
  return {city,visible}
}

test('high-rises keep the avenues, bridge approach and landmarks clear',()=>{
  const {city,visible}=skyline()
  city.update(2050,'day')
  const towers=visible(),boxes=towers.map(o=>new T.Box3().setFromObject(o))
  assert.ok(towers.length>=55&&towers.length<=85)
  assert.ok(towers.every(o=>!o.isInstancedMesh&&o.userData.entry?.kind==='solar'))
  assert.ok(new Set(towers.map(o=>o.geometry)).size<towers.length)
  const triangles=towers.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0)
  assert.ok(triangles<50000)
  assert.ok(Math.max(...boxes.map(b=>b.max.y))>=16)
  const streets=[[4.5,6.5,-36,-17],[-10,32,-29.5,-27.5],[30.1,32.24,-28.5,6.55],[5.5,31.17,-16.1,-14.1]]
  const sites=[[9,-24.5,3.15],[-1,-21,1.72],[3,-21,1.72],[18.5,-21.5,2.25]]
  for(const [i,box] of boxes.entries()){
    const {min,max}=box
    assert.equal(min.y,.84)
    assert.ok(max.y<=19)
    assert.ok((min.x>=-10&&max.x<=32&&min.z>=-36&&max.z<=-17)||
      (min.x>=25&&max.x<=35&&min.z>=-17&&max.z<=5), 'outside podium '+i)
    assert.ok(!boxes.slice(0,i).some(other=>box.intersectsBox(other)), 'overlap '+i)
    for(const [x0,x1,z0,z1] of streets){
      assert.ok(max.x<=x0||min.x>=x1||max.z<=z0||min.z>=z1,'street '+i)
    }
    for(const [x,z,r] of sites)assert.ok(box.distanceToPoint(new T.Vector3(x,.84,z))>=r,'landmark '+i)
  }
})

test('development advances every year and scrubs back to the unchanged shore',()=>{
  const {city,visible}=skyline()
  city.update(2016,'day')
  assert.equal(visible().length,0)
  let total=0
  for(let year=2018;year<=2050;year++){
    city.update(year,'day')
    city.animate(year)
    const height=visible().reduce((sum,o)=>sum+o.scale.y,0)
    assert.ok(height>total,'no growth in '+year)
    total=height
  }
  const count=visible().length
  city.update(2017,'night')
  assert.equal(visible().length,0)
  city.update(2050,'day')
  assert.equal(visible().length,count)
  assert.equal(visible().reduce((sum,o)=>sum+o.scale.y,0),total)
})

test('office lights turn on in stages and reset without accumulating color',()=>{
  const {city,visible}=skyline()
  function litPanes(light){
    city.update(2050,light)
    let lit=0
    for(const tower of visible()){
      for(const v of tower.geometry.attributes.color.array)if(v>1.5)lit++
    }
    return lit
  }
  assert.equal(litPanes('day'),0)
  const dusk=litPanes('dusk')
  assert.ok(dusk>0)
  assert.ok(litPanes('night')>dusk)
  assert.equal(litPanes('day'),0)
})
