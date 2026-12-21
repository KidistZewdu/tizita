import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { LoaderCircle, Minus, Plus, RotateCcw, RotateCw, Scan, TriangleAlert, X } from 'lucide-react'
import type { Lang } from './copy'
import type { createExhibit } from '../scene/exhibit'

const garments=[
  {en:'Habesha kemis',am:'ሐበሻ ቀሚስ'},
  {en:'Netela',am:'ነጠላ'},
  {en:'Gabi',am:'ጋቢ'}
]

// A fragment of each woven border identifies its garment.
function Swatch({index}:{index:number}) {
  return <svg viewBox="0 0 54 36" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <rect width="54" height="36" fill="#fff2d4"/>
    {[...Array(14).keys()].map(x=><path key={x} d={'M'+4*x+' 0v36'} stroke="#ad8157" strokeOpacity=".2"/>)}
    {index===2?<g stroke="#ad1830">
      <path d="M0 8H54M0 28H54" strokeWidth="1.5"/>
      <path d="M0 14H54M0 22H54" strokeWidth="5"/>
    </g>:<g>
      <path d="M0 6H54M0 30H54" stroke={index?'#b76331':'#204d72'} strokeWidth="2"/>
      <path d="M0 9H54M0 27H54" stroke="#e5ab39" strokeWidth="2"/>
      <rect y="11" width="54" height="14" fill={index?'#38717b':'#11604e'}/>
      {[9,27,45].map(x=><g key={x} transform={'translate('+x+' 18)'}>
        <path d="M-9 0 0-7 9 0 0 7Z" fill={index?'#ffdc8c':'#fff0cf'}/>
        <path d="M-6 0 0-5 6 0 0 5Z" fill={index?'#c85529':'#b1152b'}/>
        <path d="M-2 0 0-2 2 0 0 2Z" fill="#ffc252"/>
      </g>)}
    </g>}
  </svg>
}

export function Attire({lang,close}:{lang:Lang;close:()=>void}) {
  const t=(en:string,am:string)=>lang==='en'?en:am
  const dialog=useRef<HTMLDialogElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const exhibit=useRef<ReturnType<typeof createExhibit>|null>(null)
  const current=useRef(0)
  const [index,select]=useState(0)
  const [scale,setScale]=useState(1)
  const [maxZoom,setMaxZoom]=useState(1)
  const [status,report]=useState<'loading'|'ready'|'error'>('loading')
  const look=garments[index]


  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    let active=true
    import('../scene/exhibit').then(({createExhibit})=>{
      if (!active) return
      exhibit.current=createExhibit(canvas.current!,current.current,setScale)
      setMaxZoom(exhibit.current.maxZoom)
      report('ready')
    }).catch(()=>{if(active)report('error')})
    return ()=>{
      active=false
      exhibit.current?.dispose()
      exhibit.current=null
      el.close()
    }
  },[])

  function choose(i:number) {
    if (current.current===i) return
    current.current=i
    select(i)
    exhibit.current?.select(i)
  }
  function navigate(e:KeyboardEvent<HTMLDivElement>) {
    const count=garments.length
    const next=e.key==='Home'?0:e.key==='End'?count-1:
      e.key==='ArrowRight'?(index+1)%count:e.key==='ArrowLeft'?(index+count-1)%count:-1
    if (next===-1) return
    e.preventDefault()
    choose(next)
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[next].focus()
  }
  const disabled=status!=='ready'
  return <dialog ref={dialog} className="exhibit attire" lang={lang}
    aria-label={t('Ethiopian textiles','የኢትዮጵያ ልብሶች')} onCancel={close}>
    <button className="ex-glass ex-exit" onClick={close} aria-label={t('Close','ዝጋ')}><X/></button>
    <canvas ref={canvas} tabIndex={0} role="img" id="garment" aria-label={look[lang]+
      t('. Tap to zoom. Drag sideways to turn and vertically to pan. Use plus, minus, arrows and Home to reset.',
      '። ለማጉላት ይንኩ። ለማዞር ወደ ጎን፣ ለማንቀሳቀስ ወደ ላይና ወደ ታች ይጎትቱ። ለመመለስ Home ይጠቀሙ።')}/>
    {disabled&&<div className="ex-status" role="status"
      aria-label={status==='loading'?t('Preparing the exhibit','በመዘጋጀት ላይ'):t('Close and try again','ዘግተው እንደገና ይሞክሩ')}>
      {status==='loading'?<LoaderCircle/>:<TriangleAlert/>}
    </div>}
    <div className="ex-glass attire-swatches" role="tablist" aria-label={t('Choose a garment','ልብስ ይምረጡ')} onKeyDown={navigate}>
      {garments.map((item,i)=><button role="tab" key={item.en} aria-selected={index===i} aria-label={item[lang]}
        aria-controls="garment" tabIndex={index===i?0:-1} onClick={()=>choose(i)}><Swatch index={i}/></button>)}
    </div>
    <div className="ex-glass ex-controls" role="group" aria-label={t('Camera','ካሜራ')}>
      <button disabled={disabled} aria-label={t('Rotate left','ወደ ግራ ያዙሩ')} onClick={()=>exhibit.current?.rotate(-Math.PI/6)}><RotateCcw/></button>
      <button disabled={disabled} aria-label={t('Rotate right','ወደ ቀኝ ያዙሩ')} onClick={()=>exhibit.current?.rotate(Math.PI/6)}><RotateCw/></button>
      <i aria-hidden="true"/>
      <button disabled={disabled||scale<=1} aria-label={t('Zoom out','አሳንስ')} onClick={()=>exhibit.current?.zoom(1/1.4)}><Minus/></button>
      <button disabled={disabled||scale>=maxZoom} aria-label={t('Zoom in','አጉላ')} onClick={()=>exhibit.current?.zoom(1.4)}><Plus/></button>
      <button disabled={disabled} aria-label={t('Reset view','ወደ መነሻ እይታ ይመለሱ')} onClick={()=>exhibit.current?.reset()}><Scan/></button>
    </div>
  </dialog>
}
