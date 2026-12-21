import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { allowance, estimateImpact } from '../lib/impact'
import { plateArea, sites } from '../lib/model'
import type { Lang } from './copy'

const fmt = (n: number) => n.toLocaleString('en-US', {maximumFractionDigits: 0})

// A count diagram, with the tallest buildings at the back. Each symbol is
// one of the model's 36 sites, independent of its position in the 3D scene.
function PlotDiagram({floors}: {floors: number[]}) {
  return <svg viewBox="0 0 168 92" aria-hidden="true">
    {[...floors].sort((a,b)=>b-a).map((n,i)=>{
      const row = Math.floor(i/9)
      const h = n*4
      return <g key={i} transform={'translate('+(29+i%9*16-row*6)+' '+(28+row*16)+')'}>
        <path fill={n?'#dfd4b8':'#cadab2'} d="M-5 0H10L5 14H-10Z"/>
        {n ? <>
          <path fill="#cd7044" d={'M-7 11h9v-'+h+'h-9Z'}/>
          <path fill="#905035" d={'M2 11l5-8v-'+h+'l-5 8Z'}/>
          <path fill="#ffdfaa" transform={'translate(0 -'+h+')'} d="M-7 11H2L7 3H-2Z"/>
          {Array.from({length:n},(_,j)=><path key={j} stroke="#fff0cc" strokeWidth="1.4" d={'M-5 '+(9-j*4)+'h5'}/>)}
        </> : <>
          <path stroke="#6a5436" strokeWidth="1.6" d="M-2 11V4"/>
          <circle cx="-2" cy="2" r="5.9" fill="#23695a"/>
          <circle cx="-3.5" cy=".4" r="4.25" fill="#539241"/>
        </>}
      </g>
    })}
  </svg>
}

export function Impact({lang,demand,close}:{lang:Lang;demand:number;close:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [share, setShare] = useState<number>(allowance.initial)
  const {up, out} = estimateImpact(demand, share)
  const t = (en:string,am:string)=>lang==='en'?en:am
  const floorLabel = t('Floor area per person','የወለል ስፋት ለአንድ ሰው')
  useEffect(()=>{
    const el = dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])

  return <dialog ref={dialog} className="impact" aria-labelledby="impact-title" lang={lang}
    onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <article>
      <button className="circle exit" onClick={close} aria-label={t('Close','ዝጋ')}><X/></button>
      <div className="eyebrow">{t('2050 · Design experiment','2050 · የንድፍ ሙከራ')}</div>
      <h2 id="impact-title">{t('Homes and green space','ቤቶችና አረንጓዴ ቦታ')}</h2>
      <p>{t('If all '+fmt(up.area)+' m² of floor space were residential, how many people could live here?',
        'ጠቅላላው '+fmt(up.area)+' m² የወለል ስፋት ለመኖሪያ ቢውል ስንት ሰው መኖር ይችላል?')}</p>
      <div className="impact-slider">
        <label htmlFor="impact-share">{floorLabel}</label>
        <strong>{share} m²</strong>
        <input id="impact-share" type="range" min={allowance.min} max={allowance.max}
          value={share} step="1" aria-valuetext={share+' '+t('square metres','ካሬ ሜትር')}
          onChange={e=>setShare(e.currentTarget.valueAsNumber)}/>
        <div role="status" aria-atomic="true">
          {t('Each layout could house ','እያንዳንዱ ንድፍ ')}
          <b>{fmt(up.capacity)} {t('people','ሰዎችን')}</b>{t('.',' ሊያስኖር ይችላል።')}
        </div>
      </div>
      <table aria-label={t('Comparison of the two layouts','የሁለቱ ንድፎች ንጽጽር')}>
        <thead><tr>
          <th scope="col">{sites.length} {t('sites','ቦታዎች')}<br/>{plateArea} m² {t('each','እያንዳንዱ')}</th>
          <th scope="col"><PlotDiagram floors={up.floors}/>{t('Build up','ወደ ላይ')}</th>
          <th scope="col"><PlotDiagram floors={out.floors}/>{t('Build out','ወደ ጎን')}</th>
        </tr></thead>
        <tbody>
          <tr><th scope="row">{t('Potential green space','ሊተከልበት የሚችል መሬት')}</th>
            <td>{fmt(up.green)} m²</td><td>{fmt(out.green)} m²</td></tr>
          <tr><th scope="row">{t('Building footprint','ሕንፃዎች የያዙት መሬት')}</th>
            <td>{fmt(up.footprint)} m²</td><td>{fmt(out.footprint)} m²</td></tr>
          <tr><th scope="row">{t('People per developed hectare','በተገነባ መሬት ላይ በሄክታር የሰው ብዛት')}</th>
            <td>{fmt(up.density)}</td><td>{fmt(out.density)}</td></tr>
        </tbody>
      </table>
      <p>{t('Density uses only the ground covered by buildings. Green space assumes every open site is planted.',
        'የሰው ጥግግት የሚሰላው ሕንፃዎቹ በያዙት መሬት ብቻ ነው። ሁሉም ክፍት ቦታዎች በዛፎች እንደሚሸፈኑ ታስቧል።')}</p>
      <details>
        <summary>{t('How the estimates work','ስሌቱ እንዴት ይሠራል?')}</summary>
        <p>{t('Assume all floors are residential. Divide the total area by the space per person and round down to a whole person. Divide that capacity by the footprint in hectares (1 ha = 10,000 m²). The diagrams group sites by height. This exercise does not predict Bahir Dar’s population.',
          'ሁሉም ፎቆች ለመኖሪያ ይውላሉ ብለን እንውሰድ። ጠቅላላ የወለል ስፋቱን ለአንድ ሰው በተመደበው ስፋት አካፍለን ሙሉ ቁጥሩን ብቻ እንወስዳለን። ይህንን ቁጥር ሕንፃዎቹ በያዙት መሬት ስፋት በሄክታር እናካፍላለን (1 ሄክታር = 10,000 m²)። ሥዕሎቹ ቦታዎችን በከፍታ ይመድባሉ። ይህ ሙከራ የባሕር ዳርን የሕዝብ ብዛት አይተነብይም።')}</p>
      </details>
    </article>
  </dialog>
}
