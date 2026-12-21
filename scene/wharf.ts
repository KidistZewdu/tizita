import * as T from 'three'
import { bake,block,group,part,rng,rod,stone,tube,tag } from './shapes.ts'
import { person } from './village.ts'

const cream=0xffedc4, teal=0x117875, ochre=0xf3b039, rust=0xc94b29, wood=0x85502f

function reeds(){
  const g=new T.Group(), random=rng(328)
  for(const x of [4.48,5.42,6.57])for(let i=0;i<10;i++){
    const u=x+(random()-.5)*.65, z=7.49+random()*.45
    const y=.28+random()*.56, lean=(random()-.5)*.31
    rod(g,i%2?0x7d9937:0x9cad49,[u,-.11,z],[u+lean,y,z+.06],.027)
    if(i%3===0)stone(g,0xc2b44b,u+lean,y,z+.06,.11,.054,.11)
  }
  return bake(g,'Papyrus bank')
}

function landing(){
  const g=new T.Group()
  // Descend from the top of the bank to the pontoon at z=8.24.
  const ramp=group(g,5.5,.704,6.94)
  ramp.rotation.x=.091
  for(let i=0;i<13;i++)block(ramp,i%3?0xbd804d:0xd49c61,0,0,(i-6)*.2,1.17,.09,.196)
  for(const side of [-1,1]){
    const x=side*.54
    block(ramp,wood,x,-.085,0,.096,.12,2.6)
    for(const z of [-1.19,0,1.19])tube(ramp,wood,x,-.32,z,.062,.079,1.37,6)
    block(ramp,0xd29b53,x,.325,0,.062,.065,2.43)
  }
  return bake(g,'Timber landing')
}

function pontoon(solar:boolean){
  const g=new T.Group()
  // Keep the western edge east of x=4, clear of the launch at full sway.
  const deck=group(g,5.94,.63,9.42)
  for(const x of [-1.49,0,1.49])block(deck,0x244655,x,-.425,0,.57,.65,2.27)
  block(deck,teal,0,-.135,0,3.68,.19,2.36)
  block(deck,cream,0,-.05,0,3.7,.062,2.38)
  for(let i=0;i<10;i++)block(deck,i%3?0xcd8a4d:0xe2ab6e,0,-.016,(i-4.5)*.236,3.66,.032,.23)
  for(const x of [-1.62,-.54,.54,1.62]){
    tube(deck,0x26464b,x,.038,1.08,.05,.067,.16,7)
    tube(deck,ochre,x,.124,1.08,.079,.079,.034,7)
  }
  // Bench, waiting passengers and a life ring on the east rail.
  for(const z of [-.44,.44])block(deck,wood,1.29,.084,z,.25,.17,.068)
  block(deck,ochre,1.29,.18,0,.32,.053,1.21)
  block(deck,rust,1.445,.307,0,.055,.24,1.21)
  person(deck,-1.2,0,.23,3)
  person(deck,.76,0,-.26,4)
  const ring=new T.TorusGeometry(.152,.042,4,12)
  for(const side of [-1,1]){
    block(deck,cream,1.72,.17,side*.86,.062,.39,.062)
  }
  block(deck,cream,1.72,.36,0,.055,.053,1.78)
  part(deck,ring,0xf46a33,1.77,.246,.18).rotation.y=Math.PI/2

  for(const x of [-1.37,1.37]){
    if(solar){
      block(deck,teal,x,.57,0,.1,1.14,.12)
      for(const s of [-1,1])rod(deck,cream,[x,.59,0],[x,1.39,s*.78],.057)
    }else{
      for(const s of [-1,1])block(deck,teal,x,.53,s*.8,.08,1.06,.08)
      block(deck,wood,x,1.02,0,.08,.085,1.84)
    }
  }
  // The striped pitched canopy gives way to two upswept photovoltaic wings.
  for(const s of [-1,1]){
    const roof=group(deck,0,solar?1.30:1.15,s*.47)
    roof.rotation.x=s*(solar?-.36:.29)
    block(roof,solar?cream:teal,0,0,0,3.5,.085,1.045)
    if(solar){
      for(let i=0;i<6;i++)for(const z of [-.235,.235]){
        block(roof,i%2?0x24597e:0x194768,(i-2.5)*.565,.054,z,.542,.034,.447)
      }
      block(roof,ochre,0,-.018,s*.523,3.55,.094,.04)
    }else{
      for(let i=0;i<9;i++)block(roof,i%2?cream:rust,(i-4)*.38,.05,0,.381,.036,1.03)
      block(roof,ochre,0,-.018,s*.517,3.5,.101,.047)
    }
  }
  return bake(g,solar?'Solar passenger shelter':'Striped passenger shelter')
}

export function wharf(scene:T.Scene){
  const bank=reeds(), jetty=landing(), launch=pontoon(false), solar=pontoon(true)
  for(const section of [jetty,launch,solar])tag(section,'wharf')
  scene.add(bank,jetty,launch,solar)
  // Illustrative stages. Assign all visibility flags so reverse scrubbing
  // and split comparisons produce the same scene as forward playback.
  function update(year:number){
    bank.visible=year<1968
    jetty.visible=year>=1968
    launch.visible=year>=1980&&year<2027
    solar.visible=year>=2027
  }
  update(1950)
  return {update}
}
