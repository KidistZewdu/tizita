import * as T from 'three'
import { horizon } from './horizon.ts'
import { acacia,palm } from './village.ts'
import { bake,block,group,stone,rng,rod,tube,TAU } from './shapes.ts'
import type { RoomKind } from './places.ts'

// Extend the miniature outside its display base when looking out of a boat,
// vehicle or tower. The distant coast and trees have depth as the eye turns.
export function surroundings(kind:RoomKind){
  const scene=new T.Scene()
  const sky=horizon(scene)
  sky.update('day')
  sky.animate(2.9)
  const world=new T.Group(),random=rng(91)
  const road=kind==='bus'||kind==='taxi',bazaar=kind==='market',tower=kind==='tower'
  const waterline=tower?-4.5:road||bazaar?-.85:-.14
  block(world,0x198993,0,waterline-.08,0,140,.16,140)
  for(let i=0;i<850;i++){
    const a=random()*TAU,r=2.7+random()**2*34
    stone(world,[0x83ded4,0x16a2ad,0x46bdbe,0xffdf89][i%4],r*Math.sin(a),waterline+.008,r*Math.cos(a),
      .035+random()*.53,.009,.02+random()*.035).rotation.y=.2
  }
  // Uneven forest islets seen through the openings.
  for(let i=0;i<11;i++){
    const a=i*TAU/11+.04
    if(road&&Math.abs(Math.sin(a))>.8)continue
    const inset=16+12*random()
    const bank=group(world,Math.sin(a)*inset,waterline,Math.cos(a)*inset,a)
    stone(bank,0xc99b5c,0,-.33,0,5.9,1.04,3.9,true)
    stone(bank,0x83954b,0,.07,.08,5.42,.94,3.34,true)
    for(let j=0;j<5;j++){
      const tree=group(bank,(j-2)*1.63,.69,random()-.45)
      acacia(tree,0,0,.65+random()*.78,i+j)
    }
    if(i%3===1){
      const house=group(bank,0,.62,-1.32)
      tube(house,0xeabd7b,0,.9,0,1.54,1.58,1.8,16)
      tube(house,0x157170,0,2.5,0,.11,2.1,1.62,16)
      rod(house,0xffc844,[0,3.19,0],[0,4.03,0],.057)
      rod(house,0xffc844,[-.25,3.72,0],[.25,3.72,0],.059)
    }
  }
  if(road||bazaar||tower){
    const ground=road?-.23:bazaar?-.015:-3.66
    const shore=group(world,0,ground,0)
    block(shore,0xd3a265,0,-.52,0,road?88:20,1,14)
    if(road){
      block(shore,0x646a68,0,-.04,0,90,.08,5.68)
      for(let i=-15;i<=15;i++)for(const side of [-1,1]){
        block(shore,0xffe6a6,i*2.9,.01,side*2.68,1.88,.014,.092)
        block(shore,0xd9b888,i*2.9,.032,side*3.31,2.87,.092,1.08)
      }
    }
    for(const side of [-1,1])for(let i=-5;i<=5;i++){
      const x=i*(road?4.37:1.67),z=side*(4.6+1.47*random())
      if(i%3)acacia(shore,x,z,1.04+random()*.56,i+6)
      else palm(shore,x,z,1.34,i+6)
      stone(shore,0x799442,x,.14,z,.94,.46,.84,true)
    }
  }
  const backdrop=bake(world,'Landscape beyond the room')
  backdrop.castShadow=false
  scene.add(backdrop)
  const g=new T.Group()
  g.add(...scene.children)
  return g
}
