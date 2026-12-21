import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Minus, Pause, Play, Plus, RotateCw, Scan, Shirt, TriangleAlert, X } from 'lucide-react'
import type { Lang } from './copy'
import type { createMarketView } from '../scene/marketStory'

export function Market({lang,close,clothing}:{lang:Lang;close:()=>void;clothing:()=>void}) {
  const t=(en:string,am:string)=>lang==='en'?en:am
  const dialog=useRef<HTMLDialogElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const view=useRef<ReturnType<typeof createMarketView>|null>(null)
  const [duration,setDuration]=useState(0)
  const [error,failed]=useState(false)
  const [{time,playing},progress]=useState({time:0,playing:false})

  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    let active=true
    import('../scene/marketStory').then(({createMarketView,duration})=>{
      if(!active)return
      view.current=createMarketView(canvas.current!,(time,playing)=>{
        if(active)progress({time,playing})
      })
      setDuration(duration)
    }).catch(()=>{if(active)failed(true)})
    return ()=>{
      active=false
      view.current?.dispose()
      view.current=null
      el.close()
    }
  },[])

  function seek(seconds:number) {
    view.current?.seek(seconds)
    progress({time:seconds,playing:false})
  }
  const ended=duration>0&&time>=duration
  const PlayIcon=ended?RotateCw:playing?Pause:Play
  const playLabel=ended?t('Replay','እንደገና አጫውት'):playing?t('Pause','አቁም'):t('Play','አጫውት')
  const caption=time<3.75
    ? t('A shopper in a white kemis greets the fruit seller.','ነጭ ቀሚስ የለበሰችው ገዢ ለፍራፍሬ ሻጩ ሰላምታ ትሰጣለች።')
    : time<7.95
      ? t('The seller in a striped gabi hands her an orange.','ባለግርፍ ጋቢ የለበሰው ሻጭ ብርቱካን ያቀብላታል።')
      : t('She thanks him and walks away with the orange.','ሻጩን አመስግና ብርቱካኑን ይዛ ትሄዳለች።')
  return <dialog ref={dialog} className="exhibit market" lang={lang}
    aria-label={t('A morning at the market','በገበያው አንድ ጠዋት')} onCancel={close}>
    <button className="ex-glass ex-exit" onClick={close} aria-label={t('Close','ዝጋ')}><X/></button>
    <canvas ref={canvas} tabIndex={0} role="img" aria-label={caption+' '+
      t('Drag to orbit. Tap to zoom and drag to pan. Space toggles playback. Home resets the view.',
        'ለማዞር ይጎትቱ። ለማጉላት ይንኩ፣ ለማንቀሳቀስ ይጎትቱ። ለማጫወት Space፣ ለመመለስ Home ይጠቀሙ።')}/>
    {!duration&&<div className="ex-status" role="status" aria-label={error?
      t('Close and try again','ዘግተው እንደገና ይሞክሩ'):t('Opening the market','ገበያው እየተከፈተ ነው')}>
      {error?<TriangleAlert/>:<LoaderCircle/>}
    </div>}
    <button className="ex-glass market-clothing" onClick={clothing} aria-label={t('Explore clothing','ልብሶችን ይመልከቱ')}><Shirt/></button>
    <div className="ex-glass ex-controls" role="group" aria-label={t('Market controls','የገበያ ትዕይንት መቆጣጠሪያዎች')}>
      <button className="market-play" aria-label={playLabel} disabled={!duration}
        onClick={()=>view.current?.play(!playing)}><PlayIcon fill={ended?'none':'currentColor'}/></button>
      <input type="range" min={0} max={duration} step={.05} value={time} disabled={!duration}
        aria-label={t('Scene position','የትዕይንቱ ጊዜ')}
        aria-valuetext={t(time.toFixed(1)+' of '+duration+' seconds',time.toFixed(1)+' ሰከንድ ከ'+duration+' ሰከንድ')}
        style={{backgroundSize:(duration?100*time/duration:0)+'% 3px,100% 3px'}}
        onChange={e=>seek(e.currentTarget.valueAsNumber)}/>
      <i aria-hidden="true"/>
      <button disabled={!duration} aria-label={t('Zoom out','አሳንስ')} onClick={()=>view.current?.zoom(.8)}><Minus/></button>
      <button disabled={!duration} aria-label={t('Zoom in','አጉላ')} onClick={()=>view.current?.zoom(1.25)}><Plus/></button>
      <button disabled={!duration} aria-label={t('Reset view','ወደ ቀድሞው እይታ')} onClick={()=>view.current?.reset()}><Scan/></button>
    </div>
  </dialog>
}
