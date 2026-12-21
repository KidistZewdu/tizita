import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { shot, waterfront } from '../scene/cinema.ts'
import { sanctuaries } from '../scene/monasteries.ts'
import { SoftwareView } from '../scene/cpu.ts'
import { plan } from '../lib/model.ts'

test('both monastery presets center an unobstructed sanctuary on portrait and landscape screens',t=>{
  const stage=waterfront()
  t.after(()=>stage.dispose())
  const ray=new T.Raycaster()
  for(const year of [1950,2026]){
    stage.dress(year,'compact',46,'day')
    for(const aspect of [.46,.81,1.78,2.26]){
      for(const [id,site] of Object.entries(sanctuaries)){
        stage.pose(shot(id,aspect),aspect,1)
        stage.scene.updateMatrixWorld(true)
        const visible=[]
        stage.scene.traverseVisible(o=>{if(o.isMesh)visible.push(o)})
        const model=stage.scene.getObjectByName(site.name)
        assert.ok(model.geometry.attributes.position.array.every(Number.isFinite))
        ray.setFromCamera({x:0,y:0},stage.camera)
        const hit=ray.intersectObjects(visible,false)[0]
        const roof=year<2000?'Ura thatch':'Ura metal roof'
        assert.ok(hit.object===model||(id==='ura'&&hit.object.name===roof),id+' at '+aspect+' hit '+hit.object.name)
        assert.ok(hit.point.y>site.level+.34)
        for(const height of [site.level,site.level+5.62]){
          const pos=new T.Vector3(site.x,height,site.z).project(stage.camera)
          assert.ok(Math.abs(pos.x)<.8&&Math.abs(pos.y)<.91&&pos.z<1)
        }
      }
    }
  }
})

test('stone treads stay above the slope all the way down to both jetties',t=>{
  const stage=waterfront()
  t.after(()=>stage.dispose())
  stage.dress(1975,'compact',46,'day')
  stage.scene.updateMatrixWorld(true)
  const ray=new T.Raycaster()
  ray.ray.direction.set(0,-1,0)
  for(const site of Object.values(sanctuaries)){
    const hill=stage.scene.getObjectByName(site.name)
    let previous=Infinity
    for(let i=0;i<13;i++){
      const heights=[-.56,0,.56].map(offset=>{
        ray.ray.origin.set(site.x+offset,4,site.z+4.97+i*2.61/13)
        const hit=ray.intersectObject(hill,false)[0]
        assert.ok(Math.abs(hit.face.normal.y)>.999,site.name+' tread '+i)
        return hit.point.y
      })
      assert.ok(Math.max(...heights)-Math.min(...heights)<.001)
      assert.ok(heights[0]<previous&&heights[0]>.49)
      previous=heights[0]
    }
    assert.ok(previous<.62)
  }
})

test('seeking works both ways through each roof, landing and transport change',t=>{
  const stage=waterfront()
  t.after(()=>stage.dispose())
  for(const year of [1950,1967,1968,1979,1980,1999,2000,2026,2027,2050,1975,2050,1950]){
    stage.dress(year,'compact',46,'day')
    stage.pose(shot('years',1.78),1.78,0)
    for(const [name,active] of Object.entries({
      'Papyrus bank':year<1968,
      'Timber landing':year>=1968,
      'Striped passenger shelter':year>=1980&&year<2027,
      'Solar passenger shelter':year>=2027,
      'Ura thatch':year<2000,
      'Ura metal roof':year>=2000,
      'Boat 3':year>=1980,
      'Blue and white minibus':year>=1980
    }))assert.equal(stage.scene.getObjectByName(name).visible,active,year+' '+name)
    const parcels=stage.scene.getObjectByName('Modeled building sites').children
    assert.ok(parcels.length<=72)
    assert.equal(parcels.filter(p=>p.visible).length,36)
    assert.equal(parcels.filter(p=>p.visible&&!p.name.endsWith('grove')).length,plan(year,'compact',46).used)
    assert.ok(parcels.filter(p=>p.visible).every(p=>p.position.y===0))
  }
})

test('the camera stays fixed as the city rises and the same year renders identically on replay',t=>{
  const stage=waterfront(),lens=shot('years',16/9)
  const ctx={canvas:{},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:image=>{ctx.pixels=new Uint32Array(image.data.buffer).slice()}}
  const view=new SoftwareView({getContext:()=>ctx})
  t.after(()=>{view.dispose();stage.dispose()})
  view.resize(240,135,1)
  function frame(year){
    stage.dress(year,'compact',46,'day')
    stage.pose(lens,16/9,0)
    view.render(stage.scene,stage.camera)
    return ctx.pixels
  }
  const first=frame(1950),matrix=stage.camera.matrixWorld.clone()
  let rising=false
  for(let i=1;i<=100;i++){
    stage.dress(1950+i,'compact',46,'day',true)
    stage.pose(lens,16/9,i/8)
    const plots=stage.scene.getObjectByName('Modeled building sites')
    if(plots.children.some(p=>p.visible&&p.position.y<-.05))rising=true
    assert.ok(stage.camera.matrixWorld.equals(matrix))
  }
  assert.ok(rising)
  const final=frame(2050)
  const changed=first.reduce((count,value,i)=>count+Number(value!==final[i]),0)
  assert.ok(changed>first.length*.19,'visible difference with light, waves and camera held constant')
  assert.ok(frame(1950).every((v,i)=>v===first[i]))
  assert.ok(frame(2050).every((v,i)=>v===final[i]))
})
