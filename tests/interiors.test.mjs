import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { hitTest } from '../scene/navigation.ts'
import { waterfront,shot } from '../scene/cinema.ts'
import { roomScene } from '../scene/rooms.ts'
import { collection,destination,gallery,placeNames,roomLink,withinDoorway } from '../scene/places.ts'
import { roomPreviews,scenePreviews } from '../lib/previews.ts'
import { plan,building } from '../lib/model.ts'
import { SoftwareView } from '../scene/cpu.ts'

test('tapping a landmark or zooming in over its surface identifies the right place',t=>{
  const stage=waterfront()
  t.after(()=>stage.dispose())
  stage.dress(1950,'compact',46,'day')
  for(const preset of ['church','narga','ura','market','boat']){
    for(const aspect of [.49,1,1.78]){
      stage.pose(shot(preset,aspect),aspect,0)
      stage.scene.updateMatrixWorld(true)
      const hit=hitTest(stage.scene,stage.camera,{x:0,y:0})
      const expected=preset==='boat'?'sailboat':preset
      const room=destination(hit,1950)
      assert.equal(room?.kind,expected,preset+' picked '+hit.object.name+' at '+aspect)
      assert.equal(withinDoorway(expected,hit.distance,1.2),false)
      assert.equal(withinDoorway(expected,2,1.1),true)
      assert.equal(withinDoorway(expected,2,.9),false)
    }
  }
})

test('exterior facades lead to their own floor and era, while trees and water stay outside',t=>{
  const stage=waterfront()
  t.after(()=>stage.dispose())
  for(const year of [1950,1975,2000,2026,2050]){
    stage.dress(year,'compact',46,'dusk')
    stage.pose(shot('years',1.78),1.78,0)
    stage.scene.updateMatrixWorld(true)
    const model=plan(year,'compact',46)
    const plots=stage.scene.getObjectByName('Modeled building sites').children.filter(o=>o.visible)
    assert.equal(plots.length,36)
    for(const house of plots){
      const index=Number(house.name.split(' ')[1]),levels=model.floors[index]
      for(let floor=0;floor<Math.max(levels,1);floor++){
        const ray=new T.Raycaster(house.localToWorld(new T.Vector3(0,floor*.87+.41,2)),
          new T.Vector3(0,0,-1).transformDirection(house.matrixWorld))
        const hit=ray.intersectObject(house,false)[0]
        if(!levels){assert.ok(!house.userData.entry);continue}
        const selected=destination(hit,year)
        assert.equal(selected.kind,building(index,levels,year))
        assert.equal(selected.floor,floor)
        assert.equal(selected.levels,levels)
        assert.equal(selected.seed,index)
        const id=['inside',selected.kind,year,index,floor].join('/')
        assert.deepEqual(roomLink(id,46),selected)
      }
    }
    assert.ok(!stage.scene.getObjectByName('Lake Tana · shallow and deep water').userData.entry)
  }
})

test('tower, church and skiff can be selected independently on a single island',t=>{
  const stage=waterfront()
  t.after(()=>stage.dispose())
  stage.dress(2026,'compact',46,'night')
  stage.pose(shot('narga',1.5),1.5,0)
  stage.scene.updateMatrixWorld(true)
  const hill=stage.scene.getObjectByName('Narga Selassie')
  for(const [x,z,expected] of [[-3.28,1.8,'tower'],[0,0,'narga'],[0,6.08,undefined]]){
    const ray=new T.Raycaster(hill.localToWorld(new T.Vector3(x,11,z)),new T.Vector3(0,-1,0))
    const hit=ray.intersectObject(hill,false)[0]
    assert.equal(destination(hit,2026)?.kind,expected)
  }
  assert.equal(stage.scene.getObjectByName('Narga Selassie tankwa').userData.entry.kind,'tankwa')
})

test('interior browser respects transport eras and accepts valid room links only',()=>{
  for(const year of [1950,1979,1980,1999,2000,2050]){
    const names=collection(year,46).map(v=>v.kind)
    assert.equal(new Set(names).size,names.length)
    assert.equal(names.includes('ferry'),year>=1980)
    assert.equal(names.includes('taxi'),year>=2000)
  }
  assert.equal(roomLink('inside/solar/1950',46),undefined)
  assert.equal(roomLink('inside/__proto__',46),undefined)
  assert.equal(roomLink('market',46),undefined)
  assert.equal(roomLink('inside',46).kind,'tukul')
  const apartment=roomLink('inside/solar',46)
  assert.ok(apartment.levels>1)
  const top=apartment.levels-1
  const link='inside/solar/2050/'+apartment.seed+'/'
  assert.deepEqual(roomLink(link+top,46),{...apartment,floor:top})
  assert.deepEqual(roomLink(link+apartment.levels,46),apartment)
})

test('the visual gallery covers all eras and keeps the visited apartment and floor',()=>{
  assert.deepEqual(Object.keys(roomPreviews).sort(),Object.keys(placeNames).sort())
  assert.deepEqual(Object.keys(scenePreviews).sort(),['boat','clothing','compare','market','narga','overview','years'])
  const images=[...Object.values(roomPreviews),...Object.values(scenePreviews)]
  assert.equal(new Set(images).size,22)
  for(const image of images)assert.match(image,/^data:image\/webp;base64,UklGR/)
  for(const year of [1950,1964,1980,2000,2026,2027,2050]){
    const current=roomLink('inside/apartment/2026/8/2',46)
    const rooms=gallery(year,46,current)
    assert.deepEqual(rooms.map(p=>p.kind),Object.keys(placeNames))
    assert.ok(rooms.includes(current))
    for(const room of rooms){
      const url=['inside',room.kind,room.year,room.seed,room.floor].join('/')
      assert.deepEqual(roomLink(url,46),room)
    }
  }
})

test('each room has a visible cutaway, eye view and usable reverse angle',t=>{
  const ctx={canvas:{},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:frame=>{ctx.pixels=new Uint32Array(frame.data.buffer).slice()}}
  const screen=new SoftwareView({getContext:()=>ctx})
  t.after(()=>screen.dispose())
  screen.resize(123,81,1)
  for(const name of [...Object.keys(placeNames),'wharf/2026','wharf/2050']){
    const visit=roomLink('inside/'+name,46)
    const studio=roomScene(visit)
    const {scene,camera,initial,pose}=studio
    const render=(inside,turn=0)=>{
      const p=initial(inside)
      p.yaw+=turn
      pose(p,123/81,inside)
      screen.render(scene,camera,11.2)
      assert.ok(ctx.pixels.filter(Boolean).length>ctx.pixels.length*.09,name)
      assert.ok(camera.matrixWorld.elements.every(Number.isFinite))
      return ctx.pixels
    }
    const first=render(false)
    const back=render(false,Math.PI)
    assert.ok(first.some((value,i)=>value!==back[i]))
    const eye=render(true)
    assert.ok(eye.some((value,i)=>value!==first[i]))
    assert.ok(scene.children.filter(o=>o.name.startsWith('Wall ')).every(o=>o.visible))
    const reset=render(false)
    assert.ok(reset.every((v,i)=>v===first[i]),name+' closes back to the original view')
    studio.dispose()
  }
})
