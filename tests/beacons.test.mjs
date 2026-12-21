import test from 'node:test'
import assert from 'node:assert/strict'
import { makeBeacons } from '../scene/beacons.ts'
import { waterfront,shot } from '../scene/cinema.ts'
import { hitTest } from '../scene/navigation.ts'
import { destination } from '../scene/places.ts'

const homes=new Set(['tukul','cottage','apartment','solar'])

test('entry pins follow visible subjects on phones and desktops',t=>{
  const {scene,camera,dress,pose,dispose}=waterfront()
  t.after(dispose)
  const project=makeBeacons(scene)
  function pins(focus,width,height,year,time=2){
    const aspect=width/height
    dress(year,'compact',46,'day')
    pose(shot(focus,aspect),aspect,time)
    scene.updateMatrixWorld(true)
    const points=project(camera,focus,year,width,height)
    const label=[focus,width,height,year,time].join(' ')
    assert.ok(points.length<=5,label)
    assert.ok(points.filter(p=>homes.has(p.room.kind)).length<=1,label)
    for(const [i,{x,y,room}] of points.entries()){
      assert.ok(x>=32&&x<=width-32&&y-27-16>=105&&y<=height-130,label)
      for(const other of points.slice(0,i))assert.ok(Math.hypot(x-other.x,y-other.y)>=84,label)
      // Only tests pay for raycasts. The actual pixel must open the same
      // room, parcel and floor as the pin, including after timeline changes.
      const hit=hitTest(scene,camera,{x:x/width-.5,y:.5-y/height})
      assert.deepEqual(hit&&destination(hit,year),room,label+' '+room.kind)
    }
    return points
  }
  for(const [w,h] of [[1440,900],[390,844],[320,568]]){
    for(const year of [1950,2026,2050,1975]){
      const points=pins('overview',w,h,year)
      assert.ok(points.length>=3)
      assert.ok(homes.has(points[0].room.kind))
      assert.deepEqual(points.slice(1,3).map(p=>p.room.kind),['church','sailboat'])
      assert.ok(homes.has(pins('years',w,h,year)[0].room.kind))
      assert.ok(homes.has(pins('future',w,h,year)[0].room.kind))
    }
    assert.ok(pins('overview',w,h,2050,38).some(p=>p.room.kind==='sailboat'))
    for(const focus of ['market','narga','ura','church']){
      const points=pins(focus,w,h,2026)
      assert.equal(points[0].room.kind,focus)
      if(focus==='narga')assert.equal(points[1].room.kind,'tower')
    }
    const first=pins('boat',w,h,2026,0)[0]
    const later=pins('boat',w,h,2026,12)[0]
    assert.equal(first.room.kind,'sailboat')
    assert.deepEqual(first.room,later.room)
    assert.ok(Math.abs(first.x-later.x)>1)
    assert.deepEqual(pins('compare',w,h,2026),[])
  }
})
