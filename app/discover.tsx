import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import {
  Building2, BusFront, CarFront, Castle, Check, Church, Clock3, Columns2,
  Compass, DoorOpen, House, Landmark, LayoutGrid, Sailboat,
  Shirt, Ship, ShipWheel, Store, Sun, Tent, TowerControl, Waves, X
} from 'lucide-react'
import { roomPreviews, scenePreviews } from '../lib/previews'
import { gallery, placeNames, type Visit, type RoomKind } from '../scene/places'
import type { Beacon } from '../scene/beacons'

const roomIcons={
  tukul:Tent,cottage:House,apartment:Building2,solar:Sun,
  church:Church,narga:Castle,ura:Landmark,tower:TowerControl,
  market:Store,wharf:ShipWheel,sailboat:Sailboat,tankwa:Waves,
  bus:BusFront,taxi:CarFront,ferry:Ship
}
const sceneIcons={overview:Compass,boat:Sailboat,narga:Church,market:Store,clothing:Shirt,years:Clock3,compare:Columns2}
export type SceneId=keyof typeof sceneIcons

export function SceneCard({id,label,selected,action}:{
  id:SceneId;label:string;selected?:boolean;action:()=>void
}){
  const Icon=sceneIcons[id]
  return <button className="scene-card" aria-label={label} aria-pressed={selected} onClick={action}>
    <img alt="" draggable={false} src={scenePreviews[id]}/>
    <span><Icon/></span>
  </button>
}

export function ExploreButton({open,kind}:{open:()=>void;kind?:RoomKind}){
  return <button className="open-rooms" aria-label="Browse all interiors" aria-haspopup="dialog" onClick={open}>
    <img src={roomPreviews[kind??'tukul']} alt="" draggable={false}/>
    <LayoutGrid/>
  </button>
}

export function RoomPicker({year,demand,current,select,close}:{
  year:number;demand:number;current:Visit|null;select:(p:Visit)=>void;close:()=>void
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const rooms=gallery(year,demand,current)
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    const selected=el.querySelector<HTMLButtonElement>('[aria-current=true]')??el.querySelector<HTMLButtonElement>('.room-grid button')
    selected?.focus({preventScroll:true})
    selected?.scrollIntoView({block:'nearest'})
    return ()=>el.close()
  },[])
  return <dialog className="picker" ref={dialog} aria-label="Explore interiors across the years" onCancel={e=>{e.preventDefault();close()}}
    onClick={event=>{if(event.target===dialog.current)close()}}>
    <div className="picker-frame">
      <div className="picker-symbol" aria-hidden="true"><DoorOpen/></div>
      <button className="picker-close" aria-label="Close interior gallery" onClick={close}><X/></button>
      <div className="room-grid" onKeyDown={e=>{
        const grid=e.currentTarget
        const items=Array.from(grid.querySelectorAll('button'))
        const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
        const index=items.indexOf(e.target as HTMLButtonElement)
        const step=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:e.key==='ArrowUp'?-columns:e.key==='ArrowDown'?columns:0
        if(!step||index<0)return
        e.preventDefault()
        items[(index+step+items.length)%items.length].focus()
      }}>
        {rooms.map(room=>{
          const Icon=roomIcons[room.kind],active=room.kind===current?.kind
          return <button key={room.kind} aria-label={placeNames[room.kind]} aria-current={active||undefined}
            onClick={()=>select(room)}>
            <img src={roomPreviews[room.kind]} alt="" draggable={false}/>
            <span>{active?<Check/>:<Icon/>}</span>
          </button>
        })}
      </div>
    </div>
  </dialog>
}

// Projected buttons move independently of React so an animated boat
// never causes the rest of the controls to render at the frame rate.
export type PinLayer={draw:(pins:Beacon[])=>void}
export function Pins({layer,visit,zoom}:{
  layer:Ref<PinLayer>;visit:(room:Visit)=>void;zoom:(factor:number)=>void
}){
  const buttons=useRef(new Map<RoomKind,HTMLButtonElement>())
  const shown=useRef(new Map<RoomKind,Visit>())
  useImperativeHandle(layer,()=>({
    draw(pins){
      for(const kind of shown.current.keys()){
        if(!pins.some(p=>p.room.kind===kind)){
          const button=buttons.current.get(kind)
          if(button)button.hidden=true
          shown.current.delete(kind)
        }
      }
      for(const {room,x,y} of pins){
        const el=buttons.current.get(room.kind)
        if(!el)continue
        el.hidden=false
        el.style.setProperty('--preview-x','clamp('+(28-x)+'px,-34px,calc(100vw - '+(x+96)+'px))')
        el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)'
        shown.current.set(room.kind,room)
      }
    }
  }),[])
  return <div className="beacons" role="group" aria-label="Visit a place">
    {(Object.keys(placeNames) as RoomKind[]).map(kind=>{
      const Icon=roomIcons[kind]
      function open(){
        const room=shown.current.get(kind)
        if(room)visit(room)
      }
      return <button key={kind} hidden ref={el=>{
        if(el)buttons.current.set(kind,el)
        else buttons.current.delete(kind)
      }} aria-label={'Enter '+placeNames[kind]} onClick={open}
        onWheel={e=>{
          if(e.metaKey||e.ctrlKey||!e.deltaY)return
          if(e.deltaY<0)open()
          else zoom(1/1.22)
        }}>
        <i/><span><Icon/></span>
        <img src={roomPreviews[kind]} draggable={false} alt=""/>
      </button>
    })}
  </div>
}
