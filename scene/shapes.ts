import * as T from 'three'
import type { Entry,FaceRange,RoomKind } from './places.ts'

export function tag(place:T.Object3D,kind:RoomKind,seed=0,levels=1,year?:number) {
  place.userData.entry={kind,seed,levels,year} satisfies Entry
}

export type Paint = number | string
const colors = new Map<Paint,T.MeshLambertMaterial>()
const shapes = new Map<string,T.BufferGeometry>()
export const TAU = Math.PI*2

function cached(id:string, create:()=>T.BufferGeometry) {
  if (!shapes.has(id)) shapes.set(id,create())
  return shapes.get(id)!
}
export function group(parent:T.Group, x:number, y:number, z:number, rotation=0) {
  const g=new T.Group()
  g.position.set(x,y,z)
  g.rotation.y=rotation
  parent.add(g)
  return g
}
export function part(g:T.Group,geometry:T.BufferGeometry,c:Paint,x:number,y:number,z:number){
  if (!colors.has(c)) colors.set(c,new T.MeshLambertMaterial({color:c,flatShading:true}))
  const obj=new T.Mesh(geometry,colors.get(c))
  obj.position.set(x,y,z)
  g.add(obj)
  return obj
}
export function block(g:T.Group,c:Paint,x:number,y:number,z:number,w:number,h:number,d:number){
  const obj=part(g,cached('box',()=>new T.BoxGeometry()),c,x,y,z)
  obj.scale.set(w,h,d)
  return obj
}
export function tube(g:T.Group,c:Paint,x:number,y:number,z:number,top:number,bottom:number,h:number,n=8) {
  const geo=cached([top,bottom,h,n].join('/'),()=>new T.CylinderGeometry(top,bottom,h,n,1))
  return part(g,geo,c,x,y,z)
}
export function stone(g:T.Group,c:Paint,x:number,y:number,z:number,w:number,h:number,d:number,round=false){
  const obj=part(g,cached('stone'+round,()=>round?new T.DodecahedronGeometry(1,0):new T.IcosahedronGeometry(1,0)),c,x,y,z)
  obj.scale.set(w,h,d)
  return obj
}
export function rod(g:T.Group,c:Paint,a:number[],b:number[],r:number){
  const A=new T.Vector3(...a), B=new T.Vector3(...b), center=A.clone().lerp(B,.5)
  const p=part(g,cached('pole',()=>new T.CylinderGeometry(.75,1,1,5)),c,center.x,center.y,center.z)
  p.scale.set(r,A.distanceTo(B),r)
  p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize())
  return p
}
export function rng(seed:number){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296}
}

// Combine small original models into a single vertex-colored draw call per layer.
// Keep flat face normals for the cut-paper edges, including nonuniform scales.
export function bake(source:T.Group,name:string,unlit=false) {
  source.updateMatrixWorld(true)
  const pos:number[]=[], col:number[]=[]
  const v=new T.Vector3()
  const regions:FaceRange[]=[]
  source.traverse(o=>{
    if (!(o instanceof T.Mesh)) return
    const geometry=o.geometry as T.BufferGeometry, attr=geometry.getAttribute('position')
    const indices=geometry.getIndex(), material=o.material as T.MeshLambertMaterial
    // Retain pickable parts of large combined meshes without extra draw calls.
    let owner:T.Object3D|null=o
    while(owner&&!owner.userData.entry&&owner!==source)owner=owner.parent
    const entry:Entry|undefined=owner?.userData.entry
    if(entry){
      const from=pos.length/9,to=from+(indices?.count??attr.count)/3
      const previous=regions.at(-1)
      if(previous?.entry===entry&&previous.to===from)previous.to=to
      else regions.push({from,to,entry})
    }
    const color=material.color
    for (let i=0; i<(indices?.count ?? attr.count); i++){
      v.fromBufferAttribute(attr,indices?indices.getX(i):i).applyMatrix4(o.matrixWorld)
      pos.push(v.x,v.y,v.z)
      col.push(color.r,color.g,color.b)
    }
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.computeVertexNormals()
  const opts={vertexColors:true,side:T.DoubleSide}
  const mesh=new T.Mesh(geo, unlit ? new T.MeshBasicMaterial(opts) : new T.MeshLambertMaterial(opts))
  mesh.castShadow=mesh.receiveShadow=!unlit
  mesh.name=name
  if(regions.length)mesh.userData.regions=regions
  return mesh
}
