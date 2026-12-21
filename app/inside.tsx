import { useEffect, useRef, useState } from 'react'
import { Box, ChevronLeft, ChevronRight, Eye, LoaderCircle, Minus, Orbit, Pause, Plus, RotateCcw, TriangleAlert, X } from 'lucide-react'
import type { createInsideView } from '../scene/insideView'
import { collection,placeNames,type Visit } from '../scene/places'
import { roomPreviews } from '../lib/previews'
import { ExploreButton } from './discover'

type Props={room:Visit;demand:number;change:(next:Visit)=>void;close:()=>void;browse:()=>void}
export function Inside({room,demand,change,close,browse}:Props){
  const dialog=useRef<HTMLDialogElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const view=useRef<ReturnType<typeof createInsideView>|null>(null)
  const latest=useRef(room)
  const [eye,look]=useState(false)
  const [spin,rotate]=useState(false)
  const [status,report]=useState<'loading'|'ready'|'failed'>('loading')
  const places=collection(room.year,demand)
  const index=places.findIndex(p=>p.kind===room.kind)
  const title=placeNames[room.kind]+(room.levels>1?', floor '+(room.floor+1):'')
  const next=places[(index+1)%places.length],prev=places[(index+places.length-1)%places.length]
  useEffect(()=>{
    latest.current=room
    view.current?.select(room)
    if(document.activeElement===document.body&&dialog.current?.open){
      canvas.current?.focus({preventScroll:true})
    }
  },[room])
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    canvas.current!.focus({preventScroll:true})
    let alive=true
    import('../scene/insideView').then(({createInsideView})=>{
      if(!alive)return
      view.current=createInsideView(canvas.current!,latest.current,look,rotate)
      report('ready')
    }).catch(()=>{if(alive)report('failed')})
    return ()=>{
      alive=false
      view.current?.dispose()
      view.current=null
      el.close()
    }
  },[])
  return <dialog className={'exhibit inside'+(eye?' eye':'')} ref={dialog}
    aria-label={title} onCancel={event=>{event.preventDefault();close()}}>
    <canvas tabIndex={0} ref={canvas} role="img" aria-label={title+
      '. Drag to look around. Tap, pinch or scroll for details. Enter switches viewpoints. Home resets the camera.'}/>
    <div className="ex-glass catalog">
      <ExploreButton kind={room.kind} open={()=>{view.current?.stop();browse()}}/>
    </div>
    <button className="ex-glass ex-exit" onClick={close} aria-label="Leave interior"><X/></button>
    {status!=='ready'?<div className="ex-status" role="status" aria-label={status==='loading'?'Opening interior':'Could not open this room'}>
      {status==='loading'?<LoaderCircle/>:<TriangleAlert/>}
    </div>:<>
      {room.levels>1&&<div className="ex-glass floors" role="group" aria-label="Choose floor">
        {Array.from({length:room.levels},(_,i)=>room.levels-1-i).map(floor=>
          <button key={floor} aria-pressed={room.floor===floor} aria-label={'Floor '+(floor+1)}
            onClick={()=>change({...room,floor})}><i/></button>)}
      </div>}
      <div className="ex-glass ex-controls" role="group" aria-label="Interior controls">
        <button className="next-place" aria-label={'Previous interior, '+placeNames[prev.kind]} onClick={()=>change(prev)}>
          <ChevronLeft/><img src={roomPreviews[prev.kind]} alt="" draggable={false}/>
        </button>
        <button aria-label="Zoom out" onClick={()=>view.current?.zoom(1/1.44)}><Minus/></button>
        <button aria-label="Zoom in" onClick={()=>view.current?.zoom(1.44)}><Plus/></button>
        <button className="viewpoint" aria-label={eye?'See cutaway':'Look from inside'} onClick={()=>view.current?.switchView()}>
          {eye?<Box/>:<Eye/>}
        </button>
        <button aria-label={spin?'Pause rotation':'Rotate automatically'} aria-pressed={spin}
          onClick={()=>view.current?.automatic()}>{spin?<Pause/>:<Orbit/>}</button>
        <button aria-label="Reset interior view" onClick={()=>view.current?.reset()}><RotateCcw/></button>
        <button className="next-place" aria-label={'Next interior, '+placeNames[next.kind]} onClick={()=>change(next)}>
          <img src={roomPreviews[next.kind]} alt="" draggable={false}/><ChevronRight/>
        </button>
      </div>
    </>}
  </dialog>
}
