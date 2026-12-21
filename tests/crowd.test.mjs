import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { marketCrowd } from '../scene/crowd.ts'
import { makeWorld } from '../scene/world.ts'

test('two shoppers stop, greet in turn, then walk back to the stalls',()=>{
  const scene=new T.Scene()
  const crowd=marketCrowd(scene,.84)
  const [first,second]=scene.children
  const sample=mesh=>mesh.geometry.attributes.position.array.slice()
  const a=sample(first), b=sample(second)
  const x=first.position.clone(), y=second.position.clone()
  assert.ok(Math.sin(first.rotation.y)>.99&&Math.sin(second.rotation.y)<-.99)
  crowd.animate(.64)
  assert.deepEqual(first.position,x)
  assert.deepEqual(second.position,y)
  assert.notDeepEqual(sample(first),a)
  assert.notDeepEqual(sample(second),b)
  // Both feet are still planted during the two bows.
  for(const [mesh,before] of [[first,a],[second,b]]){
    const after=sample(mesh)
    for(let i=0;i<before.length;i+=3){
      if(before[i+1]<.028)assert.equal(before[i+2],after[i+2])
    }
  }
  crowd.animate(5.5)
  assert.ok(first.position.x<x.x-.25&&second.position.x>y.x+.25)
  crowd.animate(13)
  assert.deepEqual(sample(first),a)
  assert.deepEqual(sample(second),b)
  assert.deepEqual(first.position,x)
  assert.deepEqual(second.position,y)
})

test('market routes clear each other, the vendors, pottery, planting and pier',()=>{
  const scene=new T.Scene()
  makeWorld(scene)
  const base=scene.getObjectByName('Shore, market and sanctuary').geometry.attributes.position
  // Index the actual static geometry at walking height in the market.
  const cells=new Map()
  for(let i=0;i<base.count;i++){
    const x=base.getX(i),y=base.getY(i),z=base.getZ(i)
    if(x< -9||x> -2||z<2.2||z>5.7||y<.88||y>1.42)continue
    const k=Math.floor(x*5)*100+Math.floor(z*5)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push([x,z])
  }
  const actors=new T.Scene()
  const crowd=marketCrowd(actors,.84)
  let triangles=0
  for(const mesh of actors.children)triangles+=mesh.geometry.attributes.position.count/3
  assert.ok(actors.children.length===4&&triangles<3000)
  const initial=actors.children.map(o=>o.position.clone())
  const moved=new Set()
  for(let step=0;step<=480;step++){
    crowd.animate(step/8)
    actors.children.forEach((actor,j)=>{
      const {x,y,z}=actor.position
      if(initial[j].distanceTo(actor.position)>.4)moved.add(j)
      assert.ok(y>=.84&&y<.86)
      for(let k=0;k<j;k++)assert.ok(actor.position.distanceTo(actors.children[k].position)>.3)
      const key=Math.floor(x*5)*100+Math.floor(z*5)
      for(const dx of [-100,0,100])for(const dz of [-1,0,1]){
        for(const [u,v] of cells.get(key+dx+dz)??[]){
          assert.ok((x-u)**2+(z-v)**2>.15**2,actor.name)
        }
      }
    })
  }
  assert.equal(moved.size,4)
})

test('changing eras preserves the same poses in the frozen comparison',()=>{
  const scene=new T.Scene()
  const world=makeWorld(scene)
  const carrier=scene.getObjectByName('Netela and market basket')
  world.update(1950,'compact',36,'day')
  world.animate(0)
  const start=carrier.position.clone()
  const geometry=carrier.geometry.attributes.position.array.slice()
  world.animate(6)
  assert.ok(carrier.position.distanceTo(start)>.1)
  world.update(2050,'spread',46,'night')
  world.animate(0)
  assert.deepEqual(carrier.position,start)
  assert.deepEqual(carrier.geometry.attributes.position.array,geometry)
})
