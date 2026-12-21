import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { airliner } from '../scene/airliner.ts'
import { cityShot } from '../scene/skyline.ts'

test('the regional flight follows the future city and its cabin lights',()=>{
  const scene=new T.Scene(),flight=airliner(scene)
  const jet=scene.getObjectByName('Regional flight')
  const glass=jet.getObjectByName('Cabin windows')
  flight.update(2016,'day')
  assert.equal(jet.visible,false)
  flight.update(2050,'day')
  assert.equal(jet.visible,true)
  assert.ok(jet.children.every(mesh=>mesh.userData.ignorePick))
  const day=glass.material.color.getHex()
  flight.animate(8.6)
  const position=jet.position.clone()
  flight.update(2050,'night')
  assert.notEqual(glass.material.color.getHex(),day)
  flight.animate(12)
  assert.ok(jet.position.x>position.x)
  flight.animate(8.6)
  assert.ok(jet.position.equals(position))
  flight.update(2016,'day')
  assert.equal(jet.visible,false)
})

test('the entire flight path clears the highlands and towers',()=>{
  const scene=new T.Scene(),flight=airliner(scene)
  flight.update(2050,'day')
  const bounds=new T.Box3()
  for(let t=0;t<=60;t+=.5){
    flight.animate(t)
    bounds.setFromObject(scene)
    assert.ok(bounds.min.y>24)
    assert.ok(bounds.max.z<-39)
  }
})

test('the distant jet clears the spire in the final city view',()=>{
  const scene=new T.Scene(),flight=airliner(scene)
  flight.update(2050,'day')
  for(const aspect of [16/9,390/844]){
    const camera=new T.PerspectiveCamera(36,aspect,.045,320)
    const {x,y,z,yaw,angle,distance}=cityShot(aspect,2050)
    camera.position.setFromSphericalCoords(distance,Math.PI/2-angle,yaw).add(new T.Vector3(x,y,z))
    camera.lookAt(x,y,z)
    camera.updateMatrixWorld()
    const spire=new T.Vector3(9,29.5,-24.5).project(camera)
    let passes=0
    for(let t=5;t<=18;t+=.25){
      flight.animate(t)
      scene.updateMatrixWorld()
      const bounds=new T.Box3(),v=new T.Vector3()
      scene.traverseVisible(o=>{
        if(!o.isMesh)return
        const vertices=o.geometry.attributes.position
        for(let i=0;i<vertices.count;i++){
          bounds.expandByPoint(v.fromBufferAttribute(vertices,i).applyMatrix4(o.matrixWorld).project(camera))
        }
      })
      if(bounds.max.x<spire.x||bounds.min.x>spire.x)continue
      assert.ok(bounds.min.y>spire.y&&bounds.max.y<1)
      passes++
    }
    assert.ok(passes>0)
  }
})
