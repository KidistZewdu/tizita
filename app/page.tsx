'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Building2, Castle, ChevronLeft, ChevronRight, Church, History, MapPin, MapPinOff, Maximize, Minimize, Minus, Moon, Pause, Play, Plus, RotateCcw, Sun, Sunset, Trees, Volume2, VolumeX, X } from 'lucide-react'
import { Soundscape } from '../lib/sound'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronsDown, ChevronsUp, Plane, SkipForward } from 'lucide-react'
import { firstYear,tickMs,type Direction } from '../scene/skyline'
import { comparePlans } from '../lib/model'
import type { Comparison,Focus,Light,ViewState,createAtlas } from '../scene/atlas'
import { Attire } from './attire'
import { Market } from './market'
import { Inside } from './inside'
import { ExploreButton, Pins, RoomPicker, SceneCard, type PinLayer } from './discover'
import { roomLink,type Visit } from '../scene/places'

type Exhibit='clothing'|'market'|null
const route:Focus[]=['overview','boat','market','church','narga','ura','years','future']
const eras=[2016,2016,2016,2016,2016,2016,firstYear,2050]
const hours:Light[]=['dusk','day','day','dusk','dusk','day','dusk','night']
const stops=[
  {id:'narga',name:'Narga Selassie',icon:Castle},
  {id:'ura',name:'Ura Kidane Mehret',icon:Trees},
  {id:'church',name:'Round church',icon:Church}
] as const
const directions:[Direction,string,typeof ArrowUp][]=[
  ['q','Descend',ChevronsDown],['w','Fly forward',ArrowUp],['e','Ascend',ChevronsUp],
  ['a','Strafe left',ArrowLeft],['s','Fly backward',ArrowDown],['d','Strafe right',ArrowRight]
]
function link(id=''){
  history.replaceState(history.state,'',location.pathname+location.search+(id?'#'+id:''))
}
const skies={day:Sun,dusk:Sunset,night:Moon}

export default function Page(){
  const [light,illuminate]=useState<Light>('dusk')
  const [focus,look]=useState<Focus>('overview')
  const [year,date]=useState(firstYear)
  const [flying,fly]=useState(false)
  const [running,run]=useState(false)
  const [demand,grow]=useState(46)
  const [versus,compare]=useState<Comparison>(null)
  const [split,divide]=useState(50)
  const [chapter,visit]=useState<number|null>(null)
  const [panel,show]=useState<Exhibit>(null)
  const [room,openRoom]=useState<Visit|null>(null)
  const [picker,browse]=useState(false)
  const [pins,mark]=useState(true)
  const [framed,showPins]=useState(true)
  const layer=useRef<PinLayer>(null)
  const exterior=useRef<string|null>(null)
  const [muted,mute]=useState(true)
  const [full,fullscreen]=useState(false)
  const [hidden,hide]=useState(false)
  const [error,failed]=useState(false)
  const [ready,loaded]=useState(false)
  const [audio]=useState(()=>new Soundscape())
  const canvas=useRef<HTMLCanvasElement>(null)
  const before=useRef<HTMLCanvasElement>(null)
  const atlas=useRef<ReturnType<typeof createAtlas>|null>(null)
  const timer=useRef(0)
  const touring=chapter!==null
  const suspended=!!panel||!!room||picker
  const initial=useRef<ViewState>({year,pattern:'compact',demand,light,focus,versus,touring,suspended,running,flying})
  const wake=useCallback(()=>{
    hide(false)
    window.clearTimeout(timer.current)
    timer.current=window.setTimeout(()=>{
      if(window.matchMedia('(hover:hover)').matches&&
        document.querySelector('.hud:hover,.beacons button:hover,.ex-glass:hover'))return
      hide(true)
    },6800)
  },[])
  const manual=useCallback(()=>{visit(null);run(false)},[])
  const enter=useCallback((next:Visit)=>{
    manual()
    browse(false)
    const id=['inside',next.kind,next.year,next.seed,next.floor].join('/')
    if(!location.hash.startsWith('#inside')&&location.hash!=='#rooms'){
      exterior.current=location.hash.slice(1)
      history.pushState(history.state,'','#'+id)
    }else link(id)
    openRoom(next)
    wake()
  },[manual,wake])
  function gallery(){
    manual()
    if(!room){
      exterior.current=location.hash.slice(1)
      history.pushState(history.state,'','#rooms')
    }
    browse(true)
    wake()
  }
  function closePicker(){
    if(!room&&exterior.current!==null){history.back();return}
    if(!room)link()
    browse(false)
    wake()
  }
  function leave(){
    if(exterior.current!==null){
      history.back()
      return
    }
    openRoom(null)
    link()
    wake()
  }
  useEffect(()=>{
    initial.current={year,pattern:'compact',demand,light,focus,versus,touring,suspended,running,flying}
    atlas.current?.update(initial.current)
  },[year,demand,light,focus,versus,touring,suspended,running,flying])
  useEffect(()=>{
    let active=true
    import('../scene/atlas').then(({createAtlas})=>{
      if(!active)return
      let lastMoved=false
      atlas.current=createAtlas(canvas.current!,before.current!,initial.current,manual,enter,
        (points,moved)=>{
          layer.current?.draw(points)
          if(lastMoved!==moved){
            lastMoved=moved
            showPins(!moved)
          }
        })
      loaded(true)
      wake()
    }).catch(()=>{if(active)failed(true)})
    const read=()=>{
      const id=location.hash.slice(1)
      browse(id==='rooms')
      if(exterior.current===id){
        exterior.current=null
        openRoom(null)
        wake()
        return
      }
      exterior.current=null
      const inside=roomLink(id,initial.current.demand)
      openRoom(inside??null)
      if(inside){
        look('overview')
        date(inside.year)
      }
      manual()
      fly(false)
      compare(null)
      show(id==='market'||id==='clothing'?id:null)
      if(id==='years'||(/^20\d\d$/.test(id)&&+id>=firstYear&&+id<=2050)){
        look('years')
        illuminate('dusk')
        date(id==='years'?firstYear:+id)
        run(id==='years'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      }else if(id==='narga'||id==='ura'||id==='church'){
        look(id)
        illuminate(id==='narga'?'dusk':'day')
        date(firstYear)
      }else if(!id){look('overview');date(firstYear)}
      wake()
    }
    const screen=()=>fullscreen(!!document.fullscreenElement)
    read()
    window.addEventListener('hashchange',read)
    document.addEventListener('fullscreenchange',screen)
    return ()=>{
      active=false
      window.clearTimeout(timer.current)
      window.removeEventListener('hashchange',read)
      document.removeEventListener('fullscreenchange',screen)
      atlas.current?.dispose()
      audio.dispose()
    }
  },[manual,wake,enter])
  function exhibit(mode:Exhibit){
    manual()
    show(mode)
    link(mode??'')
    wake()
  }
  const reset=useCallback(()=>{
    manual()
    fly(false)
    date(firstYear)
    compare(null)
    look('overview')
    link()
    atlas.current?.home()
    wake()
  },[manual,wake])
  function go(next:Focus){
    manual()
    compare(null)
    if(focus===next)atlas.current?.home()
    look(next)
    link(next==='boat'?'':next)
    if(next==='years'){
      date(firstYear)
      illuminate('dusk')
      run(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    }
    if(next==='ura')illuminate('day')
    if(next==='narga')illuminate('dusk')
    wake()
  }
  function take(i:number){
    link()
    fly(false)
    compare(null)
    visit(i)
    run(route[i]==='years')
    look(route[i]);date(eras[i]);illuminate(hours[i])
  }
  function play(){
    if(touring)atlas.current?.pause()
    else take(focus==='overview'?1:0)
    wake()
  }
  const timeline=focus==='years'&&!versus
  const stop=stops.findIndex(s=>s.id===focus)
  function playback(){
    if(touring){atlas.current?.pause();return}
    fly(false)
    if(year===2050)date(firstYear)
    link(running?String(year):'years')
    run(!running)
    wake()
  }
  function seek(value:number){
    manual()
    fly(false)
    date(value)
    link(String(value))
    wake()
  }
  useEffect(()=>{
    if(!timeline||!running||!ready||suspended)return
    // Let the camera settle before growth begins. Advance one whole modeled
    // year per tick even on slow screens and suspend in background tabs.
    let frame=0,last=0,remaining=year===firstYear?(touring?2500:1550):0
    let current=year
    const step=(time:number)=>{
      if(last)remaining-=Math.min(time-last,tickMs)
      last=time
      if(remaining<=0){
        date(++current)
        remaining+=tickMs
        if(current>=2050){run(false);if(!touring)link('2050');wake();return}
      }
      frame=requestAnimationFrame(step)
    }
    frame=requestAnimationFrame(step)
    return ()=>cancelAnimationFrame(frame)
  },[timeline,running,ready,suspended,touring,wake])
  useEffect(()=>{
    if(chapter===null||suspended||!ready)return
    if(timeline&&running)return
    const id=window.setTimeout(()=>chapter+1===route.length?visit(null):take(chapter+1),timeline?2600:8000)
    return ()=>window.clearTimeout(id)
  },[chapter,suspended,ready,timeline,running])
  useEffect(()=>{
    function keys(e:KeyboardEvent){
      if(suspended)return
      wake()
      if(e.key==='Escape'){if(flying)fly(false);else reset()}
      if(e.code==='Space'&&(e.target===canvas.current||e.target===document.body)){
        e.preventDefault()
        if(timeline)playback()
        else if(chapter!==null)atlas.current?.pause()
        else take(0)
      }
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  },[suspended,reset,chapter,wake,manual,timeline,running,year,flying])
  async function sound(){
    if(!muted){audio.stop();mute(true);return}
    try{await audio.play();mute(false)}catch{mute(true)}
  }
  function contrast(which:Comparison){
    manual()
    link()
    compare(which)
    divide(50)
    if(which)look('compare')
    if(which==='plans')date(2050)
    if(which==='years')date(2050)
  }
  const LightIcon=skies[light]
  const plans=versus==='plans'
  const model=plans?comparePlans(demand):null
  const lang=typeof navigator!=='undefined'&&navigator.language.startsWith('am')?'am':'en'
  const hiddenTools=hidden&&!picker&&!versus&&!error&&ready&&!flying&&(!running||touring)
  return <main className={'cinema '+light+(hiddenTools?' quiet':'')+(versus?' split':'')+(!pins?' unmarked':'')}
    onPointerMove={wake} onPointerDown={wake} onFocus={wake} onWheel={wake} onKeyDown={wake}>
    <div className="world">
      <canvas ref={canvas} tabIndex={0} aria-label="Explore Bahir Dar in 3D. Tap a building or zoom in to see inside. Drag to orbit. Enter opens the place in the center. Shift and arrows pan. Home resets the camera."/>
      <canvas ref={before} hidden={!versus} aria-hidden="true" style={{clipPath:'inset(0 '+(100-split)+'% 0 0)'}}/>
      <div className="sunlight"/>
    </div>
    <Pins layer={layer} visit={enter} zoom={amount=>atlas.current?.zoom(amount)}/>
    {!versus&&<div className="hud portal">
      <button className="lake-home" onClick={reset} aria-label="Return to lakeshore"><img src="/sun.svg" draggable={false} alt=""/></button>
      <ExploreButton open={gallery}/>
    </div>}
    {versus&&<div className="divide" style={{left:split+'%'}}>
      <div><ChevronLeft/><ChevronRight/></div>
      <input type="range" min="3" max="97" step=".1" value={split} aria-label="Move comparison divider"
        aria-valuetext={model?model.up.open+' open sites on the left and '+model.out.open+' on the right':firstYear+' on the left and '+year+' on the right'}
        style={{left:'-'+split+'vw'}} onChange={e=>divide(e.currentTarget.valueAsNumber)}/>
    </div>}
    <div className="hud upper">
      {!versus&&!touring&&!running&&!flying&&<button aria-label="Show places to enter" aria-pressed={pins&&framed} onClick={()=>{
        if(!framed)atlas.current?.home()
        mark(!pins||!framed)
      }}>{pins&&framed?<MapPin/>:<MapPinOff/>}</button>}
      <button aria-label={muted?'Sound on':'Sound off'} aria-pressed={!muted} onClick={sound}>
        {muted?<VolumeX/>:<Volume2/>}
      </button>
      <button aria-label={'Change light. Currently '+light} onClick={()=>{manual();illuminate(light==='day'?'dusk':light==='dusk'?'night':'day')}}><LightIcon/></button>
      <button aria-label={full?'Exit full screen':'Full screen'} onClick={()=>{
        if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
        else void document.documentElement.requestFullscreen?.().catch(()=>{})
      }}>{full?<Minimize/>:<Maximize/>}</button>
    </div>
    {flying&&<div className="hud pilot" role="group" aria-label="Flight controls. Drag to look around. Use W A S D to move and Q E to descend or climb.">
      {directions.map(([key,label,Icon])=><button key={key} aria-label={label} aria-keyshortcuts={key} title={label+' ('+key.toUpperCase()+')'}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);atlas.current?.steer(key,true)}}
        onLostPointerCapture={()=>atlas.current?.steer(key,false)}
        onKeyDown={e=>{if(e.key===' '||e.key==='Enter')atlas.current?.steer(key,true)}}
        onKeyUp={()=>atlas.current?.steer(key,false)}
        onBlur={()=>atlas.current?.steer(key,false)}><Icon/></button>)}
    </div>}
    <div className={'hud lens'+(timeline?' time-lens':'')}>
      <button aria-label="Zoom in" onClick={()=>atlas.current?.zoom(1.5)}><Plus/></button>
      <button aria-label="Zoom out" onClick={()=>atlas.current?.zoom(1/1.5)}><Minus/></button>
      <button aria-label="Reset view" onClick={()=>{manual();atlas.current?.home()}}><RotateCcw/></button>
    </div>
    {versus?<div className="hud model-bar">
      <button aria-label="Compare years" aria-pressed={!plans} onClick={()=>contrast('years')}><History/></button>
      <button aria-label="Compare building layouts" aria-pressed={plans} onClick={()=>contrast('plans')}><Building2/></button>
      {!plans&&<output className="year">{year}</output>}
      <input type="range" aria-label={plans?'Additional floors':'Year'} min={plans?1:firstYear} max={plans?120:2050}
        value={plans?demand:year} onChange={e=>(plans?grow:date)(e.currentTarget.valueAsNumber)}/>
      <button aria-label="Close comparison" onClick={reset}><X/></button>
    </div>:timeline?<div className="hud model-bar timeline" role="group" aria-label="Bahir Dar from 2016 to 2050">
      <button className="primary" aria-label={touring?'Pause tour':running?'Pause time':year===2050?'Replay transformation':'Play transformation'} onClick={playback}>
        {touring||running?<Pause fill="currentColor"/>:year===2050?<RotateCcw/>:<Play fill="currentColor"/>}
      </button>
      <output className="year" aria-live="off">{year}</output>
      <input type="range" aria-label="Year" min={firstYear} max="2050" value={year}
        style={{'--progress':(year-firstYear)/(2050-firstYear)*100+'%'} as React.CSSProperties}
        onPointerDown={manual} onChange={e=>seek(e.currentTarget.valueAsNumber)}/>
      <button aria-label="Jump to 2050" title="2050" disabled={year===2050} onClick={()=>seek(2050)}><SkipForward/></button>
      <button aria-pressed={flying} aria-label={flying?'Exit free flight':'Enter free flight'} title="Free flight · WASD / Q E"
        onClick={()=>{manual();fly(!flying);link(String(year));wake()}}><Plane/></button>
      <button aria-label="Close timeline" onClick={reset}><X/></button>
    </div>:stop!==-1&&!touring?<nav className="hud dock" aria-label="Lake Tana churches">
      <button aria-label="Previous church" onClick={()=>go(stops[(stop+2)%3].id)}><ChevronLeft/></button>
      {stops.map(({id,name,icon:Icon})=><button key={id} aria-label={name} aria-pressed={focus===id} onClick={()=>go(id)}><Icon/></button>)}
      <button aria-label="Next church" onClick={()=>go(stops[(stop+1)%3].id)}><ChevronRight/></button>
      {focus==='ura'&&<button aria-label={year<2000?'Show metal roof':'Show thatched roof'} aria-pressed={year>=2000}
        onClick={()=>date(year<2000?2026:1975)}><History/></button>}
      <button aria-label="Return to lakeshore" onClick={reset}><X/></button>
    </nav>:<nav className="hud dock scenes" aria-label="Scenes">
      <button className="primary" aria-label={touring?'Pause tour':'Play tour'} onClick={play}>{touring?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
      <SceneCard id="overview" label="Lakeshore" selected={focus==='overview'} action={reset}/>
      <SceneCard id="boat" label="Sailboat" selected={focus==='boat'} action={()=>go('boat')}/>
      <SceneCard id="narga" label="Lake Tana monasteries" selected={stop!==-1} action={()=>go('narga')}/>
      <SceneCard id="market" label="Watch market life" selected={focus==='market'} action={()=>exhibit('market')}/>
      <SceneCard id="clothing" label="Explore traditional clothing" action={()=>exhibit('clothing')}/>
      <SceneCard id="years" label="Watch 2016 to 2050" action={()=>go('years')}/>
      <SceneCard id="compare" label="Compare city layouts" action={()=>contrast('years')}/>
    </nav>}
    {!ready&&<div className="opening">{error?<button aria-label="Retry" onClick={()=>location.reload()}><RotateCcw/></button>:<i/>}</div>}
    {room?<Inside room={room} change={enter} demand={demand} close={leave} browse={gallery}/>:
      panel==='market'?<Market lang={lang} close={()=>exhibit(null)} clothing={()=>exhibit('clothing')}/>:
      panel==='clothing'?<Attire lang={lang} close={()=>exhibit(null)}/>:null}
    {picker&&<RoomPicker year={year} demand={demand} current={room} select={enter}
      close={closePicker}/>}
  </main>
}
