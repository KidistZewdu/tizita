import * as T from 'three'
import { bake,block,group,part,rod,stone,tube } from './shapes.ts'
import { palm } from './village.ts'

const pearl=0xfff2d6, steel=0x577381, ink=0x19384c, glass=0x1c5368
const brass=0xe79e43, honey=0xffcf70, blue=0x51e4ec, jade=0x009697
const pi=Math.PI

// Road, train and markings all use distance along the same two centrelines.
function route(points:number[][],height:(distanceToEnd:number)=>number){
  const path=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)))
  const length=path.getLength()
  function sample(s:number){
    const u=T.MathUtils.clamp(s/length,0,1)
    const p=path.getPointAt(u),v=path.getTangentAt(u)
    const y=height(Math.min(s,length-s))
    return {
      yaw:-Math.atan2(v.z,v.x),y,
      at:(side=0,h=0):[number,number,number]=>[p.x-side*v.z,y+h,p.z+side*v.x]
    }
  }
  function mount(g:T.Group,s:number){
    const p=sample(s)
    return group(g,...p.at(),p.yaw)
  }
  function strip(g:T.Group,c:number,side:number,y:number,width:number,h=0){
    const vertices:number[]=[]
    const steps=Math.ceil(length/.65)
    function row(s:number){
      const {at}=sample(s)
      const a=side+width/2,b=side-width/2
      return [at(a,y),at(b,y),at(b,y-h),at(a,y-h)]
    }
    let previous=row(0)
    for(let i=1;i<=steps;i++){
      const next=row(i*length/steps)
      for(let j=0;j<(h?4:1);j++){
        const k=(j+1)%4
        vertices.push(...previous[j],...next[j],...next[k],...previous[j],...next[k],...previous[k])
      }
      previous=next
    }
    surface(g,c,vertices)
  }
  return {length,sample,mount,strip}
}

function surface(g:T.Group,c:number,vertices:number[]){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  part(g,geo,c,0,0,0)
}

// Taper successive decks in both directions, from the stern towards the bow.
function shell(g:T.Group,c:number,levels:number[][],nose=.19,tip=.68){
  const rings=levels.map(([y,w,back,front])=>[
    [front,y,-w*tip],[front-nose,y,-w],[back+.06,y,-w],[back,y,-.75*w],
    [back,y,.75*w],[back+.06,y,w],[front-nose,y,w],[front,y,w*tip]
  ])
  const verts:number[]=[]
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i]
    for(let j=0;j<8;j++){
      const k=(j+1)%8
      verts.push(...a[j],...a[k],...b[k],...a[j],...b[k],...b[j])
    }
  }
  const a=rings[0],b=rings.at(-1)!
  for(let i=1;i<7;i++)verts.push(...a[0],...a[i+1],...a[i],...b[0],...b[i],...b[i+1])
  surface(g,c,verts)
}

function bridge(g:T.Group,lamps:T.Group){
  const road=route([[8.42,6.85],[10.7,9.86],[14,12.04],[19.3,13.63],[24,14.49],
    [27,14],[30.54,11.2],[31.17,6.55]],d=>.97+1.06*T.MathUtils.smoothstep(d,0,7))
  const {strip,mount,sample,length}=road
  strip(g,steel,0,-.13,1.7,.26)
  strip(g,pearl,0,-.045,2.05,.16)
  strip(g,0x374754,0,0,1.89,.065)
  for(const side of [-1,1]){
    strip(g,pearl,side*.806,.009,.043)
    strip(g,pearl,side*.976,.12,.109,.17)
    strip(g,0x008b98,side*1.013,-.11,.07,.105)
    strip(lamps,blue,side*1.049,-.113,.018,.073)
    strip(lamps,honey,side*.976,.125,.078)
  }
  for(let s=1;s<length-.9;s+=.76){
    const dash=block(mount(g,s),0xffc964,0,.013,0,.41,.012,.054)
    dash.rotation.z=Math.atan2(sample(s+.2).y-sample(s-.2).y,.4)
  }
  for(const s of [3.4,7,15.5,23.8,length-3]){
    const base=mount(g,s)
    const h=sample(s).y
    block(base,0x6a8b91,0,-h*.5,0,.36,h,1.16)
    block(base,pearl,0,-.43,0,.48,.26,1.73)
    block(base,steel,0,.15-h,0,.65,.32,1.53)
  }

  // Each fan sits outside the traffic lanes. The two sloping legs meet
  // at a narrow gold crown, leaving a clear portal around both lanes.
  for(const s of [10.6,20]){
    const tower=mount(g,s),glow=mount(lamps,s)
    block(tower,ink,0,-1.89,0,1.04,.58,3.12)
    block(tower,pearl,0,-1.54,0,.92,.26,2.96)
    for(const side of [-1,1]){
      const foot=side*1.26
      const leg=block(tower,pearl,0,1.48,side*.68,.35,6.42,.275)
      leg.rotation.x=-side*.185
      const trim=block(tower,jade,0,1.48,side*.68,.365,6.37,.086)
      trim.rotation.x=leg.rotation.x
      const led=block(glow,honey,0,2.37,side*.66,.145,4.68,.076)
      led.rotation.x=leg.rotation.x
      block(tower,brass,0,-.33,foot*.82,.52,.36,.43)
      for(const dir of [-1,1])for(let i=0;i<6;i++){
        const hi=4.45-i*.38
        const start=sample(s).at(side*(.09+(4.6-hi)*.186),hi)
        const end=sample(s+dir*((s===10.6&&dir===1||s===20&&dir===-1?4.59:6.4)-i*.63)).at(side*.975,.103)
        rod(g,i%2?pearl:0xffdaa0,start,end,.035)
        if(i%2===0)rod(lamps,i?blue:honey,start,end,.041)
      }
    }
    block(tower,brass,0,4.68,0,.43,.36,.44)
    block(tower,pearl,0,4.96,0,.26,.28,.27)
    stone(glow,0xff8943,0,5.12,0,.112,.115,.112)
  }
  for(let s=1.95;s<length-1;s+=3.1){
    const post=mount(g,s)
    rod(post,steel,[0,0,-.99],[0,.79,-.99],.042)
    rod(post,steel,[0,.79,-.99],[0,.976,-.68],.038)
    block(post,brass,0,.97,-.61,.11,.065,.28)
    block(mount(lamps,s),honey,0,.94,-.61,.127,.06,.29)
  }
  return road
}

function electricCar(g:T.Group,l:T.Group,c:number){
  shell(g,c,[[.085,.178,-.38,.403],[.193,.204,-.416,.434],[.233,.193,-.4,.389]],.075)
  shell(g,ink,[[.233,.186,-.349,.3],[.346,.151,-.231,.135]],.068)
  block(g,c,-.05,.354,0,.31,.02,.267)
  for(const side of [-1,1]){
    for(const x of [-.257,.25]){
      tube(g,0x182733,x,.089,side*.187,.09,.09,.06,8).rotation.x=pi/2
      tube(g,0xc7d2cc,x,.089,side*.219,.046,.046,.012,6).rotation.x=pi/2
    }
    block(l,0xffefa1,.43,.186,side*.096,.024,.049,.078)
    block(l,0xff6041,-.411,.192,side*.105,.023,.048,.088)
  }
}

function drive(car:T.Group,road:ReturnType<typeof route>,offset:number,t:number){
  // Semicircular turns keep each car on the viaduct at either approach.
  const r=.424,run=road.length-1.69,oneWay=run+pi*r
  const d=T.MathUtils.euclideanModulo(2*oneWay*offset+t*2.49,2*oneWay),forward=d<oneWay
  const phase=forward?d:d-oneWay
  const a=Math.max(0,(phase-run)/r)
  const u=Math.min(phase,run)+r*Math.sin(a)
  const s=.82+(forward?u:run-u),sign=forward?1:-1
  const p=road.sample(s)
  car.position.fromArray(p.at(sign*r*Math.cos(a),.012))
  const slope=(road.sample(s+.1).y-road.sample(s-.1).y)*5
  car.rotation.set(0,p.yaw+a+(forward?0:pi),Math.atan(sign*slope*Math.cos(a)),'YXZ')
}

function viaduct(g:T.Group,lights:T.Group){
  const rail=route([[12,7.59],[15.8,8.4],[20.9,9.34],[25.3,9.64],[31.6,8.27],[36.82,8.27]],()=>4.61)
  rail.strip(g,steel,0,-.06,.64,.245)
  rail.strip(g,pearl,0,0,.83,.143)
  for(const side of [-1,1]){
    rail.strip(g,ink,side*.187,.04,.065,.04)
    rail.strip(lights,blue,side*.418,-.034,.012,.061)
  }
  // Leave the span over the road clear of piers.
  for(const s of [.72,4.17,7.62,11.07,14.52,17.52,21.16,24.55]){
    const base=rail.mount(g,s)
    block(base,0xb2c8bd,0,-2.34,0,.32,4.31,.35)
    for(const side of [-1,1])rod(base,pearl,[0,-1.14,0],[side*.67,-.24,0],.107)
    block(base,brass,0,-.4,0,1.44,.089,.47)
  }
  for(const s of [2.65,rail.length-2.67]){
    const station=rail.mount(g,s),glow=rail.mount(lights,s)
    block(station,pearl,0,-.07,-.43,5.28,.238,1.94)
    block(station,glass,0,-1.98,-.96,1.04,3.96,.66)
    for(const side of [-1,1]){
      block(station,pearl,side*.525,-1.98,-.96,.09,3.96,.689)
      block(glow,honey,side*.35,-1.91,-.602,.067,3.52,.032)
    }
    for(let i=-2;i<=2;i++){
      block(station,steel,i*1.2,.587,-1.17,.075,1.24,.077)
      rod(station,pearl,[i*1.2,.93,-1.17],[i*1.2,1.36,-.47],.039)
    }
    block(station,pearl,0,1.36,-.52,5.42,.112,1.81).rotation.x=-.127
    block(glow,honey,0,1.461,.39,5.34,.081,.05)
    for(let i=-4;i<=4;i++)block(station,glass,i*.575,1.43,-.516,.55,.028,1.66).rotation.x=-.127
  }
  const plaza=group(g,34.78,0,8.65)
  block(plaza,steel,0,.284,0,5.48,.96,4.81)
  block(plaza,pearl,0,.814,0,5.57,.239,4.852)
  block(plaza,0xd4a971,0,.937,0,5.37,.041,4.663)
  block(lights,blue,34.78,.742,11.09,5.48,.078,.046)
  for(let i=-2;i<=2;i++){
    const x=1.04*i
    block(plaza,pearl,x,1.034,1.812,.881,.202,.503)
    stone(plaza,i%2?0x8eb342:0x579747,x,1.17,1.812,.448,.24,.284)
    if(!(i%2))palm(plaza,x,1.812,.674,5+i)
    block(lights,honey,34.78+x,1.04,10.724,.732,.069,.022)
  }
  return rail
}

function tram(g:T.Group,l:T.Group,end:number){
  const nose=end?.178:.04
  block(g,ink,0,.121,0,1.209,.154,.43)
  shell(g,jade,[[.144,.254,-.743,.675],[.328,.316,-.756,.765]],nose)
  shell(g,glass,[[.328,.316,-.756,.765],[.675,.3,-.751,.76-nose]],nose)
  shell(g,pearl,[[.675,.306,-.756,.767-nose],[.756,.256,-.721,.732-nose]],nose)
  block(g,steel,-.082,.782,0,.72,.079,.331)
  for(const side of [-1,1]){
    for(let i=-2;i<=2;i++){
      const x=i*.267-.058
      block(g,ink,x,.506,.305*side,.04,.356,.033)
      block(l,i===-2?honey:0xffecad,x+.092,.491,.318*side,.149,.217,.018)
    }
    block(g,brass,-.025,.313,.317*side,1.345,.052,.03)
    block(g,pearl,-.391,.4,.322*side,.028,.529,.026)
    if(end)block(l,0xecffff,.76,.325,side*.134,.033,.065,.123)
  }
}

function quay(g:T.Group,l:T.Group){
  // A broad boardwalk above the sandy rim, with stepped floating pontoons.
  block(g,steel,22.04,.36,15.85,12.63,.97,1.44)
  block(g,pearl,22.04,.882,15.85,12.81,.24,1.63)
  block(g,0xd78d50,22.04,1.017,15.85,12.75,.038,1.56)
  block(l,honey,22.04,.806,16.682,12.71,.081,.032)
  for(let i=0;i<43;i++)block(g,0xae6838,15.78+i*.3,1.038,15.85,.018,.006,1.53)
  for(const x of [16.1,27.9]){
    block(g,steel,x,.53,14.56,.79,.912,1.41)
    block(g,pearl,x,.99,14.56,.93,.079,1.45)
  }
  for(let i=0;i<7;i++){
    const x=16.33+i*1.9
    const base=group(g,x,1.035,15.55)
    tube(base,pearl,0,.102,0,.302,.23,.209,8)
    tube(base,0x638e40,0,.206,0,.262,.265,.089,8)
    palm(base,0,0,.55+i%3*.061,i)
    tube(g,steel,x,1.584,16.46,.027,.045,1.094,6)
    tube(g,brass,x,2.144,16.46,.079,.046,.097,6)
    stone(l,honey,x,2.22,16.46,.102,.138,.102)
    if(i%3!==0){
      block(g,ink,x+.87,1.125,15.61,.617,.192,.218)
      block(g,pearl,x+.87,1.231,15.61,.681,.062,.259)
      block(g,brass,x+.87,1.343,15.507,.681,.217,.065)
    }
    for(let k=0;k<7;k++){
      const z=16.85+k*.238
      // Thin broken streaks under the lamps catch light on the water.
      block(l,k%3?0xdc9a46:0xffdc85,x+.11*Math.sin(k*7+i),.065,z,.11+.18*Math.sin(i*3+k*2)**2,.008,.036)
    }
  }
  for(const x of [16.25,21.84,27.49]){
    block(g,pearl,x,.751,17.25,.59,.134,1.44).rotation.x=.342
    block(g,ink,x,.346,18.93,.675,.224,2.12)
    block(g,0xda8c49,x,.479,18.93,.73,.075,2.127)
    for(let i=0;i<11;i++)block(g,0xf2b35f,x,.525,17.956+i*.194,.685,.02,.145)
    for(const end of [-1,1]){
      tube(g,steel,x,.378,18.93+end*.936,.077,.098,.971,7)
      tube(l,blue,x,.884,18.93+end*.936,.081,.076,.072,7)
    }
  }
}

function yacht(g:T.Group,l:T.Group,i:number){
  const accent=[0x123856,0x008d91,0xad6a32][i]
  const w=i===1?.538:.628
  shell(g,ink,[[-.152,w*.65,-1.72,1.4],[.188,w*.968,-1.918,1.94]],.85,.044)
  shell(g,i===1?accent:pearl,[[.188,w*.968,-1.918,1.94],[.485,w,-1.932,2.21]],.85,.049)
  shell(g,accent,[[.486,w,-1.932,2.21],[.547,w,-1.924,2.236]],.85,.057)
  shell(g,0xdd9d61,[[.548,w*.956,-1.91,2.191],[.575,w*.956,-1.91,2.191]],.854,.044)
  shell(g,pearl,[[.575,w*.854,-1.21,1.421],[.729,w*.851,-1.21,1.261]],.524,.379)
  shell(g,glass,[[.729,w*.851,-1.204,1.261],[1.005,w*.772,-.971,.794]],.329)
  shell(g,pearl,[[1.005,w*.877,-1.434,.932],[1.081,w*.859,-1.334,.81]])
  for(const side of [-1,1]){
    for(let k=0;k<5;k++){
      const x=-1.51+k*.591
      block(g,glass,x,.33,side*(w-.006),.419,.087,.058)
      block(l,honey,x,.33,side*w,.338,.057,.055)
      rod(g,pearl,[x,.56,side*w*.944],[x,.733,side*w*.944],.021)
    }
    const z=w*.944
    rod(g,pearl,[-1.52,.731,side*z],[1.28,.731,side*z],.025)
    rod(g,pearl,[1.28,.731,side*z],[2.132,.701,0],.025)
    block(l,honey,-.298,.791,side*w*.837,1.69,.059,.042)
    for(const x of [-.926,-.301,.356])
      rod(g,pearl,[x,.723,side*w*.879],[x-.092,1.021,side*w*.802],.037)
    block(g,pearl,-1.61,.65,side*.349,.433,.136,.222)
    block(g,accent,-1.746,.775,side*.355,.128,.111,.231)
    block(g,pearl,1.455,.613,side*.136,.45,.083,.22)
  }
  if(i!==1){
    shell(g,glass,[[1.081,.376,-.79,.521],[1.287,.318,-.574,.262]],.144)
    block(g,pearl,-.193,1.344,0,1.31,.098,.817)
  }
  if(i===0){
    for(let k=0;k<3;k++)block(g,glass,-.154+k*.216,1.404,0,.195,.022,.618)
    block(g,pearl,-1.97,.242,0,.457,.092,.846)
    block(g,0xd29257,-2.084,.302,0,.151,.029,.734)
  }
  if(i===2){
    for(const side of [-1,1]){
      rod(g,brass,[-.737,1.39,side*.37],[-.28,1.714,side*.37],.041)
      rod(g,brass,[.16,1.39,side*.37],[.16,1.714,side*.37],.041)
    }
    shell(g,brass,[[1.714,.51,-.73,.61],[1.779,.48,-.631,.563]])
    block(l,honey,-.042,1.713,.498,1.01,.042,.04)
  }
  const deck=i===1?1.076:1.394
  rod(g,pearl,[-.305,deck,0],[-.472,deck+.343,0],.061)
  tube(g,pearl,-.483,deck+.356,0,.144,.146,.091,8)
  rod(g,steel,[-.48,deck+.358,0],[-.48,deck+.672,0],.023)
  block(g,i===0?0xf26b3a:accent,-.594,deck+.579,0,.245,.12,.033)
  stone(l,0xff8841,-.48,deck+.669,0,.037,.04,.037)
}

export function marina(scene:T.Scene){
  const district=new T.Group()
  district.name='East bank'
  scene.add(district)
  const layers:{year:number;body:T.Group;lights:T.Mesh}[]=[]
  function model<Result>(name:string,year:number,build:(g:T.Group,lights:T.Group)=>Result){
    const g=new T.Group(),l=new T.Group()
    const route=build(g,l)
    const body=group(district,0,0,0)
    const lights=bake(l,name+' lights',true)
    lights.userData.ignorePick=true
    body.name=name
    body.add(bake(g,name+' structure'),lights)
    layers.push({year,body,lights})
    return {body,lights,route}
  }

  model('Palm promenade',2023,quay)
  const boats=[[13.41,18.78,pi+.342],[19.02,18.727,.215],[24.66,19.106,pi+.39]].map(([x,z,a],i)=>{
    const m=model('Motor yacht '+(i+1),[2026,2031,2045][i],(g,l)=>yacht(g,l,i)).body
    m.position.set(x,.016,z)
    m.rotation.y=a
    if(i===1)m.scale.setScalar(.886)
    return m
  })
  const {body:bridgeBody,lights:strip,route:road}=model('Cable-stayed crossing',2033,bridge)
  const colors=strip.geometry.getAttribute('color') as T.BufferAttribute
  const base=colors.array.slice(),points=strip.geometry.getAttribute('position')
  colors.setUsage(T.DynamicDrawUsage)

  const cars=[pearl,0xe56c32,0x269aa7,0xffbf37,pearl,0xf05841,0x467bc6,0x71b846,pearl].map((c,i)=>
    model('Electric car '+i,2033+i%4,(g,l)=>electricCar(g,l,c)).body)
  const {route:rail}=model('Elevated railway',2040,viaduct)
  const train=[-1,0,1].map(end=>model('Tram car '+(end+2),2040,(g,l)=>tram(g,l,end)).body)

  function update(year:number,light:'day'|'dusk'|'night'){
    district.visible=year>=2023
    for(const layer of layers){
      layer.body.visible=year>=layer.year
      layer.lights.visible=light!=='day'
    }
  }
  function animate(t:number){
    if(!district.visible)return
    boats.forEach((boat,i)=>{
      boat.position.y=.018+.034*Math.sin(t*1.11+i*1.29)
      boat.rotation.x=.019*Math.cos(t*.97+i)
      boat.rotation.z=.014*Math.sin(t*1.3+i)
    })
    if(!bridgeBody.visible)return
    if(strip.visible){
      for(let k=0;k<colors.count;k++){
        const pulse=.78+.22*Math.sin(points.getX(k)*.89-2.6*t)
        colors.setXYZ(k,base[3*k]*pulse,base[3*k+1]*pulse,base[3*k+2]*pulse)
      }
      colors.needsUpdate=true
    }
    cars.forEach((car,i)=>drive(car,road,(i+.43)/cars.length,t))
    if(!train[0].visible)return
    const trip=T.MathUtils.clamp(.5+.55*Math.sin(t*.268),0,1)
    train.forEach((car,i)=>{
      const s=2.65+trip*(rail.length-5.32)+(i-1)*1.53
      const p=rail.sample(s)
      car.position.fromArray(p.at())
      car.rotation.y=p.yaw+(i===0?pi:0)
    })
  }
  animate(0)
  update(2016,'day')
  return {update,animate}
}
