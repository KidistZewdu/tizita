import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronRight, Download, X } from 'lucide-react'
import { facts, observations, compareYears, study } from '../lib/evidence'
import { comparePlans, plateArea, sites, type Pattern } from '../lib/model'
import type { Lang } from './copy'

const fmt=(x:number)=>x.toLocaleString('en-US',{maximumFractionDigits:2})

export function Experiment({lang,pattern,demand,setPattern,setDemand}:{lang:Lang;pattern:Pattern;demand:number;setPattern:(value:Pattern)=>void;setDemand:(n:number)=>void}){
  const t=(en:string,am:string)=>lang==='en'?en:am
  const {up,out,difference}=comparePlans(demand)
  const model=pattern==='compact'?up:out
  return <div className="experiment">
    <div className="patterns">
      {(['compact','spread'] as Pattern[]).map(k=><button key={k} aria-pressed={pattern===k} onClick={()=>setPattern(k)}>{k==='compact'?t('Build up','ወደ ላይ'):t('Build out','ወደ ጎን')}</button>)}
    </div>
    <label className="demand"><span>{t('Additional floors','ተጨማሪ ፎቆች')}<b>{demand}</b></span>
      <input type="range" min="1" max="120" step="1" value={demand} onChange={e=>setDemand(+e.target.value)}/>
    </label>
    <dl className="results" aria-live="polite">
      <div><dt>{t('Total floor area','የወለል ስፋት')}</dt><dd>{fmt(model.area)} m²</dd></div>
      <div><dt>{t('Footprint','የተያዘ መሬት')}</dt><dd>{fmt(model.footprint)} m²</dd></div>
      <div><dt>{t('Open sites','ክፍት ቦታዎች')}</dt><dd>{model.open} / {sites.length}</dd></div>
    </dl>
    <p>{t('Building up keeps '+fmt(difference)+' m² more ground open for the same floor area.', 'ወደ ላይ መገንባት ተመሳሳይ የወለል ስፋት ይሰጣል። '+fmt(difference)+' m² ተጨማሪ መሬት ክፍት ይቀራል።')}</p>
  </div>
}

export function Info({mode,lang,close,experiment}:{mode:'data'|'about';lang:Lang;close:()=>void;experiment:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  const t=(en:string,am:string)=>lang==='en'?en:am
  const [from,setFrom]=useState(1984),[to,setTo]=useState(2019)
  const result=compareYears(from,to)
  const csv=['year,built_up_ha,source',...observations.map(o=>[o.year,o.ha,study.url].join(','))].join('\n')
  useEffect(()=>{
    const el=ref.current!
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog ref={ref} onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close()}} aria-labelledby="info-title">
    <article>
      <button className="circle exit" onClick={close} aria-label={t('Close','ዝጋ')}><X/></button>
      <div className="eyebrow">{mode==='data'?t('City data · Bahir Dar','የከተማ መረጃ · ባሕር ዳር'):t('About the atlas','ስለ አትላሱ')}</div>
      <h2 id="info-title">{mode==='data'?t('Built-up land','ግንባታ ያረፈበት መሬት'):t('Tizita · ትዝታ','ትዝታ · Tizita')}</h2>
      {mode==='data'?<>
        <p>{study[lang]}</p>
        <div className="graph" aria-label={t('Built-up land in hectares','የግንባታ ስፋት በሄክታር')}>
          {observations.map(o=><div key={o.year} className={o.year===from||o.year===to?'selected':''}><b>{o.year}</b>
            <div><i style={{width:o.ha/observations.at(-1)!.ha*100+'%'}}/></div><span>{fmt(o.ha)} ha</span>
          </div>)}
        </div>
        <div className="compare">
          <label>{t('From','ከ')}<select value={from} onChange={e=>setFrom(+e.target.value)}>
            {observations.filter(o=>o.year<to).map(o=><option key={o.year}>{o.year}</option>)}
          </select></label>
          <label>{t('To','እስከ')}<select value={to} onChange={e=>setTo(+e.target.value)}>
            {observations.filter(o=>o.year>from).map(o=><option key={o.year}>{o.year}</option>)}
          </select></label>
        </div>
        <dl className="results" aria-live="polite">
          <div><dt>{t('Land added','የተጨመረ መሬት')}</dt><dd>{fmt(result.changeHa)} ha</dd></div>
          <div><dt>{t('Area ratio','የስፋት ጥምርታ')}</dt><dd>{fmt(result.factor)}×</dd></div>
          <div><dt>{t('Annual growth','ዓመታዊ ዕድገት')}</dt><dd>{fmt(result.annualPct)}%</dd></div>
        </dl>
        <details><summary>{t('How the numbers work','ስሌቱ እንዴት ይሠራል?')}</summary>
          <p>{t('Land added is the final area minus the initial area. The ratio divides the final area by the initial area. The compound annual rate is calculated over '+result.years+' years.', 'የተጨመረው መሬት የሁለቱ ስፋቶች ልዩነት ነው። ጥምርታው የመጨረሻውን ስፋት ለመጀመሪያው በማካፈል ይገኛል።')}</p>
          <code>100 × [( {observations.find(o=>o.year===to)!.ha} / {observations.find(o=>o.year===from)!.ha} ) ^ (1 / {result.years}) − 1] = {fmt(result.annualPct)}%</code>
        </details>
        <div className="citations"><a href={study.url} target="_blank" rel="noreferrer">{study.credit} <ArrowUpRight/></a>
          <a target="_blank" rel="noreferrer" href={study.licenseUrl}>CC BY 4.0 <ArrowUpRight/></a>
          <a download="bahir-dar-land.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)}>{t('Download measurements','መረጃ ያውርዱ')} <Download/></a></div>
      </>:<>
        <p>{t('Tizita means memory in Amharic. This interactive miniature follows one imagined street on Lake Tana’s southern shore from 1950 to 2050.', 'ትዝታ በጣና ሐይቅ ደቡባዊ ዳርቻ ያለ ምናባዊ መንገድን እ.ኤ.አ. ከ1950 እስከ 2050 ያሳያል።')}</p>
        <h3>{t('How to explore','አጠቃቀም')}</h3>
        <p>{t('Drag to orbit, pinch or scroll to zoom, and select a marker to read its story. With the scene focused, use the arrow keys, +, − and Home. All years are Gregorian.', 'ለማዞር ይጎትቱ፣ ለማጉላት ሁለት ጣቶችን ይጠቀሙ። ታሪኩን ለማንበብ ምልክት ይምረጡ። ዓመታቱ ሁሉ እ.ኤ.አ. ናቸው።')}</p>
        <h3>{t('Evidence and imagination','መረጃና ምናብ')}</h3>
        <p>{t('The streets, dates of individual buildings and landmarks are artistic interpretations. Only the four satellite observations in City data are measured land areas. The scene and original plucked soundtrack evoke a place, without reproducing a map or archival recording.', 'መንገዶቹ፣ ሕንፃዎቹና ቦታዎቹ በምናብ የተሳሉ ናቸው። የመሬት ስፋት መረጃ የተለካው በከተማ መረጃ ውስጥ ለተጠቀሱት አራት ዓመታት ብቻ ነው።')}</p>
        <h3>{t('The 2050 experiment','የ2050 ሙከራ')}</h3>
        <p>{t('Compare '+sites.length+' hypothetical sites with '+plateArea+' m² per floor. Building up adds floors to occupied sites first, up to six per site. Building out fills empty sites first. Both start with the same 2026 buildings. The market, church and roads are excluded. These scenarios illustrate design choices. They do not forecast population.', 'በ'+sites.length+' ምናባዊ ቦታዎች ላይ እያንዳንዱ ወለል '+plateArea+' m² ነው። ወደ ላይ ሲገነባ በተያዙ ቦታዎች እስከ ስድስት ፎቆች ይጨመራሉ። ወደ ጎን ሲገነባ ክፍት ቦታዎች ቅድሚያ ያገኛሉ። ገበያው፣ ቤተ ክርስቲያኑና መንገዶች አልተካተቱም። ይህ ትንበያ አይደለም።')}</p>
        <div className="citations">{Object.values(facts).map(f=><a key={f.url} href={f.url} target="_blank" rel="noreferrer">{f.credit}<ArrowUpRight/></a>)}</div>
      </>}
      <button className="action" onClick={experiment}>{t('Try the 2050 model','የ2050 ሞዴል ይሞክሩ')}<ChevronRight/></button>
    </article>
  </dialog>
}
