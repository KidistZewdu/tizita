import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {waterfront,shot} from '../scene/cinema.ts'
import {pick} from '../scene/navigation.ts'

test('the lake, mountains, birds and sun exist in world space and respond to time and light',()=>{
  const stage=waterfront()
  stage.dress(1950,'compact',46,'dusk')
  stage.pose(shot('overview',16/9),16/9,0)
  stage.scene.updateMatrixWorld(true)
  assert.ok(stage.camera.isPerspectiveCamera)
  const bird=stage.scene.getObjectByName('Birds in flight')
  const ridge=stage.scene.getObjectByName('Layers of the highlands')
  const sun=stage.scene.getObjectByName('Sun and moon')
  const lake=stage.scene.getObjectByName('Lake Tana · shallow and deep water')
  for(const obj of [bird,ridge,sun,lake]){
    assert.ok(obj.isMesh)
    const sizes=new T.Box3().setFromObject(obj).getSize(new T.Vector3())
    assert.ok(Math.min(...sizes.toArray())>.0001,obj.name)
  }
  const first=bird.geometry.attributes.position.array.slice()
  stage.pose(shot('overview',16/9),16/9,3)
  assert.ok(first.some((v,i)=>v!==bird.geometry.attributes.position.array[i]))
  const color=sun.material.color.getHex()
  stage.dress(2050,'spread',46,'night')
  assert.notEqual(sun.material.color.getHex(),color)
  assert.equal(bird.visible,false)
  stage.dispose()
})

test('the camera frames the shore, market, church and boats in wide and portrait views',()=>{
  const stage=waterfront()
  stage.dress(1950,'compact',46,'day')
  for(const aspect of [1.777,.81,.462]){
    for(const name of ['overview','market','boat','church','future','compare']){
      const lens=shot(name,aspect)
      stage.pose(lens,aspect,1.6)
      stage.scene.updateMatrixWorld(true)
      const p=new T.Vector3(lens.x,lens.y,lens.z).project(stage.camera)
      assert.ok(Math.hypot(p.x,p.y)<.0001&&p.z<1&&p.z>0,name)
      const hit=pick(stage.scene,stage.camera,{x:0,y:0})
      assert.ok(hit&&hit.toArray().every(Number.isFinite),name)
      if(name==='overview'){
        for(const entry of ['Boat 0','Sun and moon']){
          const q=stage.scene.getObjectByName(entry).position.clone().project(stage.camera)
          assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1,entry+' '+aspect)
        }
      }
    }
  }
  stage.dispose()
})
