import { ArrowLeft, ArrowUpRight, ChevronsLeftRight, Trees } from 'lucide-react'
import { comparePlans } from '../lib/model'
import type { Comparison } from '../scene/atlas'
import type { Lang } from './copy'

type Setting={lang:Lang; demand:number}

export function Reveal({lang,demand,year,versus,split,move,exit}:Setting&{
  year:number; versus:NonNullable<Comparison>; split:number
  move:(p:number)=>void; exit:()=>void
}){
  const t=(en:string,am:string)=>lang==='en'?en:am
  const plans=versus==='plans'
  const {up,out}=comparePlans(demand)
  const name=plans?t('Compare layouts','ንድፎቹን ያወዳድሩ'):t('Compare years','ዓመታትን ያወዳድሩ')
  const set=(v:number)=>move(Math.max(0,Math.min(100,Math.round(v*10)/10)))
  return <div className="reveal">
    <div className="split-labels">
      {[up,out].map((choice,i)=><div key={i}>
        <span>{plans?(i?t('Build out','ወደ ጎን'):t('Build up','ወደ ላይ')):i?year:1950}</span>
        <small>{plans?choice.open+t(' open sites',' ክፍት ቦታዎች'):i?
          year>2026?t('Imagined future','ምናባዊ የወደፊት ዘመን'):year===2026?t('Present day','ዛሬ'):t('Historical view','ታሪካዊ ምስል')
          :t('Historical view','ታሪካዊ ምስል')}</small>
      </div>)}
    </div>
    <div className="seam" role="slider" tabIndex={0} aria-label={name}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(split)}
      aria-valuetext={Math.round(split)+'% '+(plans?t('Build up','ወደ ላይ'):'1950')}
      onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={e=>{
        if(!e.currentTarget.hasPointerCapture(e.pointerId))return
        const rect=e.currentTarget.parentElement!.getBoundingClientRect()
        set((e.clientX-rect.left)*100/rect.width)
      }}
      onDoubleClick={()=>move(50)}
      onKeyDown={e=>{
        const keys:Record<string,number>={ArrowLeft:split-5,ArrowRight:split+5,ArrowUp:split+5,ArrowDown:split-5,Home:0,End:100}
        if(Object.hasOwn(keys,e.key)){e.preventDefault();set(keys[e.key])}
      }}>
      <i><ChevronsLeftRight/></i>
      {split===50&&<span aria-hidden>{t('Drag to compare','ለማወዳደር ይጎትቱ')}</span>}
    </div>
    <button className="exit-split" onClick={exit}><ArrowLeft/>{plans?t('Back to model','ወደ ሞዴሉ'):t('Back to explore','ወደ መነሻ')}</button>
  </div>
}

export function DesignComparison({lang,demand,setDemand,impact}:Setting&{setDemand:(n:number)=>void;impact:()=>void}){
  const t=(en:string,am:string)=>lang==='en'?en:am
  const {up,difference}=comparePlans(demand)
  return <footer className="compare-figures">
    <label className="demand">
      <span>{t('Additional floors','ተጨማሪ ፎቆች')}<b>{demand}</b></span>
      <input type="range" min="1" max="120" step="1" value={demand} onChange={e=>setDemand(+e.target.value)}/>
    </label>
    <button className="design-result" onClick={impact} title={t('Homes & green space','ቤቶችና አረንጓዴ ቦታ')}>
      <Trees/>
      <span aria-live="polite"><b>{t('Building up saves ','ወደ ላይ መገንባት ')}{difference.toLocaleString('en-US')} m²{t(' of land',' መሬት ይቆጥባል')}</b>
        <span>{t('Both layouts provide ','ሁለቱም ንድፎች ')}{up.area.toLocaleString('en-US')} m²{t(' of floor space',' የወለል ስፋት ይሰጣሉ')}</span>
      </span>
      <ArrowUpRight/>
    </button>
  </footer>
}
