import type * as T from 'three'
import { plan,building } from '../lib/model.ts'

export const placeNames={
  tukul:'Thatched round home',cottage:'Lakeside cottage',apartment:'Apartment',solar:'Solar apartment',
  church:'Round church',narga:'Narga Selassie',tower:'Narga tower',ura:'Ura Kidane Mehret',
  market:'Market stalls',wharf:'Boat landing',ferry:'Passenger ferry',sailboat:'Sailboat',tankwa:'Papyrus boat',
  bus:'Minibus',taxi:'Three-wheel taxi'
}
export type RoomKind=keyof typeof placeNames
export type Entry={kind:RoomKind;seed:number;levels:number;year?:number}
export type Visit=Entry & {year:number;floor:number}
export type FaceRange={from:number;to:number;entry:Entry}

// For a picked facade use the actual storey under the pointer. The rooftop
// and any decorative details above the last window lead to the top floor.
export function destination(hit:T.Intersection,year:number):Visit|undefined {
  const mesh=hit.object, face=hit.faceIndex??-1
  const regions:FaceRange[]|undefined=mesh.userData.regions
  const entry:Entry|undefined=mesh.userData.entry??regions?.find(r=>r.from<=face&&face<r.to)?.entry
  if(!entry)return
  const floor=entry.levels===1?0:Math.max(0,Math.min(entry.levels-1,
    Math.floor(mesh.worldToLocal(hit.point.clone()).y/.87)))
  return {...entry,year:entry.year??year,floor}
}

export function withinDoorway(kind:RoomKind,depth:number,zoom:number){
  if(zoom<=1||depth<=0)return false
  const radius=kind==='narga'||kind==='ura'||kind==='church'?4.5:
    kind==='bus'||kind==='taxi'?1.08:kind==='tankwa'?1.66:2.85
  return depth/zoom<=radius
}

// One example per kind for the icon-only room browser. Selecting a house
// directly always takes precedence over the representative parcel.
export function collection(year:number,demand:number){
  const list:Visit[]=[]
  const add=(kind:RoomKind,seed=0,levels=1,at=year)=>{
    const previous=list.findIndex(p=>p.kind===kind)
    const room={kind,seed,levels,year:at,floor:0}
    if(previous===-1)list.push(room)
    else if(list[previous].levels<levels)list[previous]=room
  }
  plan(year,'compact',demand).floors.forEach((n,i)=>{
    const kind=building(i,n,year)
    if(kind!=='grove')add(kind,i,n)
  })
  for(const kind of ['church','narga','tower','ura','market','wharf','sailboat','tankwa'] as const)add(kind)
  if(year>=1980){add('ferry');add('bus')}
  if(year>=2000)add('taxi')
  return list
}

// The gallery spans the timeline. Keep the actual room and floor selected
// from the street, filling absent types from their representative eras.
export function gallery(year:number,demand:number,current?:Visit|null):Visit[]{
  const byKind=new Map<RoomKind,Visit>()
  for(const when of new Set([year,1950,2026,2050])){
    for(const room of collection(when,demand)){
      if(!byKind.has(room.kind))byKind.set(room.kind,room)
    }
  }
  if(current)byKind.set(current.kind,current)
  return (Object.keys(placeNames) as RoomKind[]).map(kind=>byKind.get(kind)!)
}

export function roomLink(id:string,demand:number):Visit|undefined {
  const [route,name,date,parcel,level]=id.split('/')
  if(route!=='inside'||(name&&!Object.hasOwn(placeNames,name)))return
  const fallback=name==='solar'?2050:['apartment','bus','taxi','ferry'].includes(name)?2026:1950
  const year=/^\d{4}$/.test(date)&&+date>=1950&&+date<=2050?+date:fallback
  const rooms=collection(year,demand)
  if(!name)return rooms[0]
  const example=rooms.find(p=>p.kind===name)
  if(!example)return
  const levels=plan(year,'compact',demand).floors[+parcel]
  const selected=levels&&building(+parcel,levels,year)===name?{...example,levels,seed:+parcel}:example
  if(Number.isInteger(+level)&&+level>=0&&+level<selected.levels)selected.floor=+level
  return selected
}
