import * as T from 'three'
import { group, block, tube, stone, rod, part, rng, TAU } from './shapes.ts'

type Place='market'|'wharf'|'ferry'|'sailboat'|'tankwa'|'bus'|'taxi'
type Point=[number,number,number]
const ivory=0xffedcb, chalk=0xfbf4de, gold=0xffba32, rust=0xd94826, orange=0xff6725
const teal=0x137673, mint=0x4cc2ad, ink=0x173444, steel=0xb5cbc7, navy=0x124472
const wood=0x915030, cedar=0xaf6737, bark=0x542d22, honey=0xe5a159, rope=0xf7cd80
const half=Math.PI/2

function panel(root:T.Group,angle:number){
  const wall=group(root,0,0,0)
  wall.userData.wall=angle
  return wall
}

function ring(g:T.Group,c:number,x:number,y:number,z:number,r:number,t:number,n=18){
  return part(g,new T.TorusGeometry(r,t,5,n),c,x,y,z)
}

// Chamfered display bases with raised facets along the waterline.
function base(g:T.Group,type:'water'|'earth'|'road',width:number,depth:number){
  const water=type==='water',road=type==='road'
  const y=water?-.135:road?-.21:0
  function layer(c:number,top:number,height:number,pad:number){
    const x=width/2-pad,z=depth/2-pad,b=.35
    const outline=new T.Shape()
    outline.moveTo(-x+b,-z)
    for(const [u,v] of [[x-b,-z],[x,-z+b],[x,z-b],[x-b,z],[-x+b,z],[-x,z-b],[-x,-z+b]])outline.lineTo(u,v)
    outline.closePath()
    const geo=new T.ExtrudeGeometry(outline,{depth:height,bevelEnabled:true,bevelThickness:.013,bevelSize:.016,bevelSegments:1})
    part(g,geo,c,0,top-height-.013,0).rotation.x=-half
  }
  layer(0x173139,-.28,.064,.085)
  layer(0xb47f45,-.248,.024,.02)
  if(!road)layer(water?0x0c646b:0x925037,y-.04,.2+y,0)
  layer(water?0x18949b:road?0x59696a:0xe2a760,y,.038,.02)
  if(water){
    const random=rng(16)
    for(let i=0;i<166;i++){
      const x=(random()-.5)*(width-.88),z=(random()-.5)*(depth-.24)
      if(Math.abs(z)<.97&&Math.abs(x)<2)continue
      stone(g,[0x8dd7cc,0x25828d,0x34b1af,0xc2e7ce][i%4],x,y+.001,z,.069+.29*random(),.013,.015+.029*random()).rotation.y=-.19
    }
  }else if(road){
    const pitch=(width-.66)/7
    for(const side of [-1,1])for(let i=0;i<7;i++)block(g,i%2?ivory:gold,(i-3)*pitch,y+.008,side*(depth*.5-.22),pitch*.69,.015,.054)
  }else{
    for(let i=0;i<10;i++)for(let j=0;j<8;j++){
      if((i===0||i===9)&&(j===0||j===7))continue
      block(g,[0xeab66e,0xd89954,0xe6a958,0xeeb975][(i*5+j*7)%4],(i-4.5)*.58,-.011,(j-3.5)*.53,.567,.036,.514)
    }
  }
}

function cord(g:T.Group,x:number,y:number,z:number,s:number){
  const coil=group(g,x,y,z)
  coil.scale.setScalar(s)
  for(let i=0;i<3;i++)for(const d of [.145,.219,.294]){
    const b=ring(coil,i%2?honey:rope,0,.042+.072*i,0,d,.039,17)
    b.rotation.x=half
    b.scale.y=1.2
  }
  rod(coil,honey,[.11,.22,.24],[.34,.042,.41],.032)
  rod(coil,honey,[.34,.042,.41],[.48,.033,.29],.033)
}

function floatRing(g:T.Group,x:number,y:number,z:number,s:number){
  const hoop=group(g,x,y,z)
  hoop.scale.setScalar(s)
  ring(hoop,orange,0,0,0,.35,.112,24)
  ring(hoop,rope,0,0,0,.49,.018,24)
  for(let i=0;i<4;i++){
    const band=group(hoop,0,0,0)
    band.rotation.z=i*half+.42
    tube(band,chalk,.35,0,0,.116,.116,.137,10)
    rod(band,ivory,[.43,0,0],[.494,0,0],.025)
  }
  return hoop
}

function chest(g:T.Group,x:number,z:number,s:number,c:number){
  const trunk=group(g,x,0,z)
  trunk.scale.setScalar(s)
  block(trunk,c,0,.276,0,.84,.51,.54)
  block(trunk,bark,0,.451,0,.852,.05,.56)
  block(trunk,c,0,.54,0,.855,.127,.554)
  for(const u of [-.277,.277]){
    block(trunk,bark,u,.308,0,.077,.614,.568)
    block(trunk,gold,u,.454,.295,.103,.103,.024)
    block(trunk,c,u,.454,.311,.051,.043,.017)
  }
  for(const u of [-.103,.103])block(trunk,gold,u,.655,0,.032,.111,.059)
  block(trunk,bark,0,.714,0,.238,.044,.057)
  return trunk
}

function crate(g:T.Group,x:number,z:number,s:number){
  const p=group(g,x,0,z)
  p.scale.setScalar(s)
  block(p,wood,0,.326,0,.851,.648,.719)
  for(let i=0;i<4;i++)block(p,i%2?cedar:0xc77b42,(i-1.5)*.205,.351,0,.193,.67,.734)
  for(const v of [-.37,.37]){
    for(const y of [.068,.609])block(p,honey,0,y,v,.87,.099,.064)
    block(p,honey,0,.34,v,.894,.084,.05).rotation.z=.548
  }
  for(const u of [-.39,.39])block(p,honey,u,.346,0,.109,.701,.813)
  return p
}

function basket(g:T.Group,x:number,y:number,z:number,s:number,c:number){
  const b=group(g,x,y,z)
  b.scale.setScalar(s)
  tube(b,0xcd8039,0,.117,0,.365,.247,.234,12)
  for(const [i,tint] of [ivory,c,gold,bark].entries()){
    const r=.279+i*.027
    tube(b,tint,0,.066+i*.052,0,r+.018,r,.041,12)
  }
  tube(b,bark,0,.241,0,.315,.315,.01,12)
  return b
}

function produce(g:T.Group,x:number,y:number,z:number,c:number,s=1){
  const b=basket(g,x,y,z,s,c===rust?teal:rust)
  for(let i=0;i<15;i++){
    const a=i*TAU/9,d=i<9?.233:i<14?.136:0
    const u=d*Math.sin(a),v=d*Math.cos(a),h=i<9?.292:i<14?.41:.512
    stone(b,c,u,h,v,.095,.103,.095).rotation.y=a
    if(i%2===0)stone(b,0x577e39,u-.027,h+.086,v,.076,.025,.037).rotation.z=-.42
  }
}

function clayPot(g:T.Group,x:number,y:number,z:number,s:number,c:number){
  const p=group(g,x,y,z)
  p.scale.setScalar(s)
  tube(p,c,0,.161,0,.273,.157,.322,12)
  tube(p,c,0,.434,0,.11,.273,.228,12)
  tube(p,c,0,.616,0,.132,.113,.155,12)
  tube(p,ivory,0,.33,0,.27,.278,.032,12)
  tube(p,c,0,.697,0,.153,.153,.051,12)
  tube(p,0x482721,0,.727,0,.11,.112,.012,12)
  for(const t of [-1,1])ring(p,c,.172*t,.502,0,.093,.028,10)
}

function textile(g:T.Group,x:number,y:number,z:number,s:number,c:number){
  const cloth=group(g,x,y,z)
  cloth.scale.setScalar(s)
  block(cloth,c,0,0,0,.66,.93,.033)
  for(const side of [-1,1]){
    for(const h of [.237,.274,.399,.427])block(cloth,ivory,0,h*side,.019,.659,.017,.008)
    for(let j=-2;j<3;j++)block(cloth,gold,j*.122,.337*side,.02,.066,.066,.018).rotation.z=.7854
  }
  for(let i=0;i<13;i++)block(cloth,i%2?c:ivory,(i-6)*.05,-.5,0,.025,.105,.026)
  return cloth
}

function awning(g:T.Group,x:number,z:number,w:number,c:number){
  const canvas=group(g,x,2.31,z)
  for(let i=0;i<9;i++){
    const u=(i-4)*w/9,tint=i%2?ivory:c
    block(canvas,tint,u,.144,0,w/9,.047,1.126).rotation.x=.27
    block(canvas,tint,u,-.067,.54,w/9,.14,.039)
    stone(canvas,tint,u,-.132,.54,w/17.3,.095,.032)
    if(i%2===0)tube(canvas,gold,u,-.244,.54,.009,.036,.088,6)
  }
}

function scale(g:T.Group){
  const balance=group(g,0,.079,0)
  tube(balance,bark,0,.023,0,.156,.184,.058,10)
  tube(balance,gold,0,.385,0,.018,.032,.683)
  stone(balance,gold,0,.754,0,.059,.059,.059)
  const beam=group(balance,0,.678,0)
  beam.rotation.z=.068
  block(beam,ink,0,0,0,.857,.032,.044)
  for(const side of [-1,1]){
    const pan=group(beam,.407*side,0,0)
    pan.rotation.z=-.068
    for(let j=0;j<3;j++){
      const a=TAU*j/3
      rod(pan,gold,[0,0,0],[.172*Math.sin(a),-.345,.172*Math.cos(a)],.011)
    }
    tube(pan,0xd89236,0,-.372,0,.189,.124,.062,12)
    if(side<0)stone(pan,rust,0,-.3,0,.093,.09,.093)
    else tube(pan,ink,0,-.289,0,.046,.064,.115)
  }
}

function bazaar(root:T.Group){
  base(root,'earth',6.04,4.48)
  const back=panel(root,Math.PI)
  for(const sign of [-1,1]){
    const x=sign*1.416,tone=sign<0?rust:0xe99c21
    const booth=group(back,x,0,-1.69)
    block(booth,sign<0?0x204d4c:0x722c23,0,1.18,0,2.72,2.36,.103)
    for(let i=-4;i<=4;i++)block(booth,sign<0?0x2c685f:0x8f462d,.297*i,1.18,.052,.228,2.3,.032)
    for(const u of [-1.322,1.322]){
      block(booth,wood,u,1.186,.401,.107,2.372,.111)
      rod(booth,cedar,[u,1.971,.41],[u+.335*Math.sign(-u),2.32,.41],.042)
      for(const y of [1.93,2.01,2.244])tube(booth,honey,u,y,.401,.088,.088,.036)
    }
    block(booth,bark,0,2.349,.42,2.85,.106,.1)
    awning(booth,0,.358,2.8,tone)
    for(const u of [-.866,.866])textile(booth,u,1.65,.092,.95,sign<0?rust:teal)
    const tray=group(booth,0,1.67,.144)
    tray.rotation.x=half-.1
    for(const [i,col] of [bark,honey,ivory,teal,rust,ivory,teal,gold].entries()){
      const r=.391-i*.047
      tube(tray,col,0,i*.013,0,r,r,.016,16)
    }
    for(const h of [.33,1.077])block(booth,cedar,0,h,.223,2.549,.057,.371)
    for(let i=0;i<6;i++){
      clayPot(booth,(i-2.5)*.398,.36,.233,.644+.05*(i%3),[0xc45a2f,0x653123,0xd47137][i%3])
    }
    const counter=group(root,x,0,-.056)
    block(counter,bark,0,.358,0,2.46,.69,.685)
    for(let i=0;i<13;i++)block(counter,i%2?wood:cedar,(i-6)*.187,.36,.34,.18,.696,.039)
    block(counter,honey,0,.726,0,2.555,.088,.733)
    for(const u of [-.834,.834])textile(counter,u,.439,.387,.685,sign<0?teal:rust)
    for(let i=0;i<4;i++){
      const u=(i-1.5)*.604
      if(sign===1&&i<2)continue
      produce(counter,u,.77,0,[rust,orange,0x8faf31,gold,0x7a9f3f,0xd4311e][sign<0?i:i+2],.79)
    }
    if(sign===1){
      const plinth=group(counter,-.605,.762,0)
      block(plinth,teal,0,.046,0,1.112,.081,.453)
      scale(plinth)
    }
  }
  for(let i=0;i<3;i++){
    const x=-2.433+i*.603,z=.824+.205*(i%2),height=[.55,.739,.48][i]
    tube(root,0xe2ad65,x,height*.5,z,.287,.247,height,12)
    tube(root,ivory,x,height-.052,z,.31,.308,.133,12)
    stone(root,[0xae4320,0xf8bc3d,0x9f532c][i],x,height,z,.327,.137,.324)
  }
  clayPot(root,2.305,0,.896,1.27,0xb54b25)
  clayPot(root,1.657,0,.878,.96,0xdf7735)
  clayPot(root,1.947,0,1.308,.706,0x713725)
  for(const side of [-1,1]){
    const a=group(root,side*2.57,0,-.831,side*.19)
    crate(a,0,0,.774)
    produce(a,0,.534,0,side<0?0xa2b345:gold,.795)
  }
}

function bollard(g:T.Group,x:number,z:number){
  tube(g,ink,x,.035,z,.116,.129,.07)
  tube(g,ink,x,.161,z,.072,.07,.188)
  tube(g,gold,x,.263,z,.123,.123,.053)
  for(const y of [.118,.157,.196])tube(g,rope,x,y,z,.085,.085,.028,12)
}

function dock(root:T.Group,year:number){
  base(root,'water',6.14,4.85)
  const w=5.26,d=3.58,early=year<1980,solar=year>2026
  block(root,early?bark:teal,0,-.12,0,w,.135,d)
  for(let j=0;j<15;j++)block(root,[0xca8349,0xbd7740,0xc27f43][j%3],0,-.038,(j-7)*d/15,w,.076,d/15-.009)
  for(const sign of [-1,1]){
    const z=sign*1.726
    block(root,early?cedar:ivory,0,-.04,z,5.28,.129,.13)
    for(const x of [-2.455,-.655,.657,2.455])bollard(root,x,z)
    for(const x of [-2.11,-.11,1.83])ring(root,ink,x,-.064,z+sign*.12,.177,.042,14)
    const side=panel(root,sign*half)
    for(const v of [-1.398,0,1.398]){
      const u=sign*2.52
      tube(side,early?wood:teal,u,.421,v,.059,.082,1.122)
      tube(side,early?rope:gold,u,.901,v,.067,.066,.097)
      tube(side,bark,u,1.001,v,.094,.094,.056)
      if(v===-1.398){
        tube(side,0xffc856,u,1.186,v,.144,.106,.325)
        tube(side,ink,u,1.401,v,.047,.201,.13,6)
        for(const dx of [-1,1])for(const dz of [-1,1])rod(side,bark,[u+dx*.076,1,v+dz*.076],[u+dx*.105,1.364,v+dz*.105],.016)
      }
    }
    for(const h of [.53,.824])rod(side,early?rope:ivory,[sign*2.52,h,-1.402],[sign*2.52,h,1.402],.035)
  }
  const rear=panel(root,Math.PI)
  for(const x of [-2.21,-.72,.72,2.21])tube(rear,early?wood:teal,x,.51,-1.426,.049,.061,1.022)
  for(const h of [.542,.954])block(rear,early?rope:ivory,0,h,-1.426,4.513,.05,.062)
  floatRing(rear,early?1.442:-1.658,.84,-1.31,.924)
  if(early){
    for(const [x,z,s] of [[-1.788,-.784,1.17],[-.842,-.791,.904],[-1.71,.14,1.021]])crate(root,x,z,s)
    cord(root,-1.788,.823,-.784,.9)
    chest(root,.238,-.89,.96,teal)
    produce(root,-.707,0,.095,0x97ad2d,1.271)
    for(let i=0;i<4;i++)clayPot(root,1.585+.463*(i%2),0,.007+.542*Math.floor(i/2),.792-(i%2)*.13,i%2?0x8d492a:0xc35931)
    cord(root,1.259,0,-.783,.95)
    return
  }
  for(const x of [-2.176,2.176]){
    block(rear,teal,x,1.18,-1.08,.128,2.36,.132)
    for(const side of [-1,1])rod(rear,ivory,[x,1.643,-1.08],[x+side*.371,2.331,-1.08],.05)
  }
  block(rear,teal,0,2.33,-1.053,4.926,.116,.165)
  if(solar){
    const roof=group(rear,0,2.506,-1.089)
    roof.rotation.x=.267
    block(roof,ivory,0,0,0,4.91,.093,1.18)
    for(let i=0;i<8;i++)for(const z of [-.281,.281])block(roof,0x205d8f,(i-3.5)*.596,.061,z,.576,.032,.539)
    for(const z of [-.567,.567])block(roof,gold,0,0,z,4.97,.111,.049)
  }else awning(rear,0,-1.01,5.043,rust)
  const bench=group(root,.137,0,-.767)
  for(const x of [-.893,.893]){
    block(bench,teal,x,.229,0,.089,.458,.49)
    block(bench,teal,x,.683,-.244,.083,.868,.086).rotation.x=-.093
  }
  for(let i=0;i<3;i++){
    block(bench,i===1?honey:gold,0,.464,(i-1)*.17,2.337,.072,.162)
    block(bench,i%2?0xf78632:0xd6522c,0,.693+i*.154,-.205-.013*i,2.337,.138,.081)
  }
  chest(root,-1.653,-.412,1.125,0xac4429).rotation.y=.25
  chest(root,1.808,-.361,.811,0x196288).rotation.y=-.128
  cord(root,1.871,0,.676,1.123)
  crate(root,-1.873,.685,.763)
  produce(root,-1.873,.535,.685,orange,.76)
}

// A passenger launch and a sailing boat share a timber inner skin and flared
// gunwales. Each cross section follows the narrowing bow instead of a solid box.
function hull(g:T.Group,ferry:boolean){
  base(g,'water',6.28,3.95)
  const xs=[-2.825,-2.42,-1.913,-1.37,-.83,-.23,.37,.97,1.51,1.993,2.46,2.899]
  const widths=[.63,.83,.94,.982,1,1,.985,.953,.88,.698,.418,.029]
  const beam=ferry?1.283:1.05
  const plank=[0xad6938,0xce8449,0xc17a43,0xd89352]
  function strip(c:number,...corners:Point[]){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute([...corners[0],...corners[1],...corners[2],...corners[0],...corners[2],...corners[3]],3))
    part(g,geom,c,0,0,0)
  }
  function station(i:number,j:number,side:number):Point{
    const x=xs[i],w=widths[i]*beam
    const lift=(i===0?.115:Math.max(0,x-1.5)**2*.16)
    const [height,flare]=[[-.135,.84],[0,.923],[.175,.966],[.245,.994],[.31,1],[.34,1],[.34,.936],[0,.86]][j]
    return [x,height+Math.max(0,height/.34)*lift,w*flare*side]
  }
  const colors=ferry?[ink,navy,ivory,0x125886,ink,ivory,cedar]:[bark,ivory,teal,cedar,bark,honey,wood]
  for(let i=0;i<xs.length-1;i++){
    for(const side of [-1,1]){
      for(let j=0;j<7;j++){
        strip(colors[j],station(i,j,side),station(i+1,j,side),station(i+1,j+1,side),station(i,j+1,side))
      }
      rod(g,honey,station(i,7,side),station(i,6,side),.034)
      rod(g,ivory,station(i,6,side),station(i+1,6,side),.026)
    }
    const p=(k:number,z:number):Point=>[xs[k],0,widths[k]*beam*.888*z]
    for(let j=0;j<4;j++){
      const a=j/2-1,b=a+.5
      strip(plank[(4*i+j)%4],p(i,a),p(i,b),p(i+1,b),p(i+1,a))
    }
    for(const z of [-.5,0,.5])rod(g,wood,p(i,z),p(i+1,z),.011)
  }
  for(const i of [0,xs.length-1])for(let j=0;j<5;j++){
    strip(colors[j],station(i,j,-1),station(i,j,1),station(i,j+1,1),station(i,j+1,-1))
  }
}

function paddle(g:T.Group,x:number,y:number,z:number,s:number,yaw:number){
  const pole=group(g,x,y,z,yaw)
  pole.scale.setScalar(s)
  rod(pole,wood,[-1.296,0,0],[1.236,0,0],.047)
  rod(pole,bark,[-1.287,0,-.138],[-1.287,0,.138],.043)
  stone(pole,cedar,1.069,0,0,.463,.047,.166,true)
  block(pole,honey,.919,.038,0,.879,.018,.038)
  return pole
}

function sail(root:T.Group){
  hull(root,false)
  for(const x of [-1.635,1.18]){
    block(root,wood,x,.283,0,.364,.099,1.821)
    for(const z of [-.625,.625])block(root,bark,x,.126,z,.234,.251,.125)
    for(const u of [-.099,.099])block(root,honey,x+u,.342,0,.158,.039,1.816)
  }
  textile(root,-1.59,.381,0,.596,teal).rotation.x=-half
  chest(root,-.885,-.46,.828,0xaf3922)
  cord(root,-.691,0,.324,.923)
  cord(root,1.906,0,-.031,.78)
  const mast=group(root,.182,0,0)
  tube(mast,bark,0,1.343,0,.054,.096,2.686)
  for(const y of [.065,.156,.255,1.37,1.452,2.423])tube(mast,honey,0,y,0,y<1?.125:.094,y<1?.125:.094,.072)
  // The sail is furled at the boom to leave the working deck open.
  rod(mast,wood,[0,1.49,0],[-2.298,1.49,-.199],.053)
  for(let j=0;j<3;j++){
    rod(mast,j===1?rope:ivory,[-.099,1.56+j*.052,-.021],[-2.25,1.56+j*.052,-.198],.082)
  }
  for(let i=0;i<5;i++){
    const x=-.342-.409*i
    tube(mast,i===2?rust:wood,x,1.591,x*.087,.167,.167,.057,10).rotation.z=half
  }
  rod(mast,rope,[0,2.474,0],[-2.251,1.473,-.198],.018)
  rod(mast,rope,[0,2.47,0],[2.61,.471,0],.018)
  for(let j=0;j<4;j++){
    const y=2.577-.026*Math.sin(j*1.24)
    block(mast,rust,-.151-j*.17,y,.039*Math.cos(j*1.24),.183,.237-j*.029,.022).rotation.y=.227*Math.sin(j*1.24)
  }
  paddle(root,-.361,.454,-.714,1.033,-.026)
  const helm=group(root,-2.33,.075,0)
  block(helm,bark,0,.194,0,.1,.464,.054)
  rod(helm,wood,[0,.388,0],[.612,.525,.21],.047)
  bollard(root,2.367,.022)
}

function reeds(root:T.Group){
  base(root,'water',6.18,3.658)
  const tint=[0xf1b445,0xe59a35,0xf8c152,0xffd67a]
  for(let j=-4;j<=4;j++){
    const edge=Math.abs(j)===4
    const p=(x:number):Point=>{
      const bend=Math.abs(x/2.847)**3
      return [x,-.077+(edge?.157:0)+bend*(x>0?.783:.661),j*.232*(1-.843*bend)]
    }
    for(let i=0;i<10;i++){
      const x=-2.847+i*.5694,a=p(x),b=p(x+.5694)
      const axis=new T.Vector3(...b).sub(new T.Vector3(...a))
      const bundle=group(root,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
      const length=axis.length()
      bundle.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
      const width=edge?.184:.122
      tube(bundle,tint[(j+5)%4],0,0,0,width,width,length+.031,8)
      for(let k=0;k<6;k++){
        const u=width*Math.cos(k*TAU/6),v=width*Math.sin(k*TAU/6)
        tube(bundle,tint[(j+8+k)%4],u,0,v,.022,.022,length+.04,5)
      }
      if(i%2===0){
        for(const y of [-.036,.036]){
          tube(bundle,wood,0,y,0,width+.024,width+.024,.05,10)
        }
      }
    }
  }
  for(const x of [-2.693,2.693]){
    const band=ring(root,wood,x,x>0?.675:.582,0,.345,.061)
    band.rotation.y=half
    band.scale.set(1.397,1,1)
  }
  const straw=group(root,-1.246,.25,0)
  for(let i=0;i<3;i++){
    const u=i===1?.21:0,z=.197*(i-1)
    const sheaf=group(straw,0,u,z)
    sheaf.rotation.z=half-.121
    for(let j=0;j<8;j++){
      const a=TAU*j/8
      tube(sheaf,j%2?0xa9ab42:0xc6b546,.086*Math.cos(a),0,.086*Math.sin(a),.047,.055,1.48+.027*(j%4),6)
    }
    for(const y of [-.46,.23,.514])tube(sheaf,wood,0,y,0,.149,.149,.062,10)
  }
  const catchOfDay=basket(root,-.096,.068,-.216,1.38,teal)
  for(let i=-1;i<=1;i++){
    const fish=group(catchOfDay,0,.296,i*.123,-.205)
    stone(fish,i===0?0x648995:steel,0,0,0,.219,.086,.065)
    stone(fish,ink,.129,.051,.034,.016,.016,.016)
    stone(fish,0x467689,-.218,.007,0,.066,.096,.043).rotation.z=.433
  }
  const seat=group(root,.943,.089,.025)
  block(seat,bark,0,.048,0,.675,.115,1.46)
  textile(seat,0,.122,0,1.19,rust).rotation.x=-half
  tube(seat,honey,0,.17,.116,.341,.349,.041,16)
  tube(seat,rope,0,.251,.116,.15,.209,.164,16)
  tube(seat,teal,0,.219,.116,.194,.217,.062,16)
  paddle(root,-.278,.268,.707,1.361,-.305).rotation.z=-.141
}

// Cab controls and upholstered seats face +X, with a central sightline
// from the rear of the passenger deck through the windscreen.
function seat(g:T.Group,x:number,z:number,c:number,w=.588){
  const s=group(g,x,0,z)
  block(s,ink,0,.059,0,.341,.094,w*.617)
  block(s,0x305263,0,.223,0,.141,.367,w*.511)
  block(s,bark,0,.393,0,.55,.096,w)
  block(s,c,.029,.477,0,.511,.135,w*.993)
  block(s,ivory,.288,.463,0,.018,.015,w*.921)
  const back=group(s,-.241,.757,0)
  back.rotation.z=.139
  block(back,c,0,0,0,.118,.767,w)
  block(back,c===teal?0x185b5f:0x24465b,-.064,-.019,0,.027,.697,w*.896)
  block(back,ivory,0,.297,0,.145,.131,w*1.012)
  block(back,gold,.008,.229,0,.147,.023,w*1.04)
  // A woven strip sits above a pocket with a folded seat-back tray.
  block(back,c,-.08,.115,0,.013,.118,w*.869)
  for(const y of [.067,.159])block(back,ivory,-.089,y,0,.01,.012,w*.872)
  for(let i=-2;i<3;i++)block(back,i%2?ivory:gold,-.089,.113,i*w*.146,.012,.049,.049).rotation.x=.7854
  block(back,ink,-.085,-.144,0,.025,.255,w*.715)
  block(back,c,-.099,-.145,0,.019,.228,w*.681)
  block(back,steel,-.116,-.033,0,.033,.033,w*.164)
  block(back,steel,-.122,.287,0,.045,.038,w*.708)
  for(const side of [-1,1]){
    const v=side*w*.498
    block(s,steel,-.06,.537,v,.052,.217,.042)
    block(s,ink,.002,.665,v,.337,.061,.071)
    block(back,steel,-.093,.256,v*.704,.081,.105,.036)
  }
}

function steering(g:T.Group,x:number,y:number,z:number,nautical:boolean){
  const c=nautical?cedar:0x1f2c31
  const helm=group(g,x,y,z)
  helm.rotation.z=-.463
  const wheel=group(helm,0,0,0,-half)
  const count=nautical?8:3
  ring(wheel,c,0,0,0,.202,.031)
  for(let j=0;j<count;j++){
    const a=TAU*j/count
    const r=nautical?.278:.201
    rod(wheel,c,[0,0,0],[r*Math.cos(a),r*Math.sin(a),0],.024)
    if(nautical)stone(wheel,honey,r*Math.cos(a),r*Math.sin(a),0,.03,.034,.03)
  }
  tube(wheel,c,0,0,-.14,.042,.058,.325).rotation.x=half
  tube(wheel,nautical?gold:steel,0,0,.024,.068,.068,.065,12).rotation.x=half
}

function dashboard(g:T.Group,x:number,z:number,ship:boolean){
  const a=group(g,x,0,z)
  block(a,ship?wood:ink,.065,.398,0,.348,.796,.634)
  const consoleTop=group(a,-.014,.856,0)
  consoleTop.rotation.z=.427
  block(consoleTop,ship?honey:0x405363,0,0,0,.452,.162,.706)
  for(const side of [-1,1]){
    const v=.137*side
    tube(consoleTop,steel,.033,.096,v,.108,.108,.041,16)
    tube(consoleTop,ink,.033,.119,v,.094,.094,.014,16)
    rod(consoleTop,orange,[.033,.132,v],[.097,.132,v+side*.037],.009)
    for(let i=0;i<7;i++){
      const a=(i-3)*.609
      block(consoleTop,ivory,.033+.078*Math.cos(a),.128,v+.078*Math.sin(a),.011,.008,.01)
    }
  }
  for(let j=0;j<6;j++)block(consoleTop,[mint,ivory,rust,gold][j%4],-.137,.091,(j-2.5)*.064,.05,.021,.045)
  steering(a,-.294,.941,0,ship)
}

function cabin(root:T.Group,ferry:boolean){
  const trim=ferry?navy:0x156dbd
  const back=ferry?-2.121:-2.426,front=ferry?1.59:2.391
  const width=ferry?1.047:1.012,span=front-back,center=(front+back)/2
  for(const side of [-1,1]){
    const z=side*width,g=panel(root,side>0?0:Math.PI)
    block(g,ferry?ivory:trim,center,.443,z,span,.732,.081)
    block(g,ferry?rust:ivory,center,.66,z,span,.084,.109)
    block(g,ivory,center,.808,z,span,.113,.122)
    for(let i=0;i<6;i++){
      const u=back+.043+(span-.086)*i/5
      block(g,ivory,u,1.265,z,.086,.909,.098)
      if(i<5){
        block(g,trim,u+span/10,1.454,z,span/5,.047,.049)
        if(!ferry){
          for(let j=0;j<3;j++)block(g,j%2?0xa73524:rust,u+.081+j*.049,1.294,z-side*.072,.048,.786,.068)
          block(g,gold,u+.129,1.113,z-side*.082,.159,.063,.082)
        }
      }
    }
    block(g,ivory,center,1.712,z,span,.105,.121)
    block(g,ferry?navy:trim,center,1.792,z,span+.048,.059,.129)
    if(ferry){
      floatRing(g,back+.64,.985,z-side*.098,.69)
      for(let i=0;i<3;i++){
        const u=back+.87+i*.76
        const vest=group(g,u,.497,z-side*.1)
        for(const s of [-1,1])block(vest,orange,s*.083,0,0,.159,.432,.14)
        for(const y of [-.116,.041])block(vest,ink,0,y,0,.347,.033,.146)
      }
    }
  }
  for(const x of [back,front]){
    const end=panel(root,x>0?half:-half)
    for(const z of [-width,0,width])block(end,ivory,x,1.25,z,.077,.907,.074)
    for(const y of [.77,1.713])block(end,ivory,x,y,0,.098,.092,width*2)
    block(end,ferry?ivory:trim,x,.393,0,.081,.783,width*2)
    block(end,ferry?rust:ivory,x,.658,0,.1,.078,width*2)
    if(x===front){
      block(end,ink,x-.032,1.589,0,.031,.217,.038)
      block(end,ink,x-.053,1.507,0,.073,.147,.481)
      block(end,steel,x-.092,1.507,0,.018,.113,.438)
      for(const s of [-1,1])rod(end,ink,[x+.057,.825,s*.873],[x+.057,1.132,s*.197],.017)
      if(ferry)for(const side of [-1,1]){
        block(end,navy,x-.067,1.621,side*.647,.108,.193,.266)
        const dial=group(end,x-.084,1.55,side*.647,-half)
        tube(dial,cedar,0,0,0,.119,.119,.052,16).rotation.x=half
        tube(dial,ivory,0,0,.033,.097,.097,.017,16).rotation.x=half
        rod(dial,rust,[0,0,.044],[.047,.057,.044],.011)
      }
    }
  }
}

function launch(root:T.Group){
  hull(root,true)
  cabin(root,true)
  for(const s of [-1,1]){
    for(const x of [-1.551,-.758,.029])seat(root,x,s*.612,teal)
    for(const x of [-1.752,-.672,.831])ring(root,ink,x,.172,s*1.248,.189,.054)
    const rail=panel(root,s>0?0:Math.PI)
    const pts:Point[]=[[1.65,.733,.98*s],[2.013,.758,.798*s],[2.465,.88,.474*s],[2.824,1.01,.053*s]]
    for(const [i,p] of pts.entries()){
      rod(rail,ivory,[p[0],p[1]-.483,p[2]],p,.023)
      if(i>0)rod(rail,ivory,pts[i-1],p,.022)
    }
  }
  seat(root,.805,-.492,0xb54726)
  dashboard(root,1.423,-.492,true)
  chest(root,1.046,.593,.791,0x89402c)
  cord(root,2.026,0,.017,.831)
  for(const z of [-.573,.573])bollard(root,-2.557,z)
}

function wheel(root:T.Group,x:number,z:number){
  const wheel=group(root,x,.145,z)
  for(const [i,c] of [0x222c30,0x354448,steel,ink,steel].entries()){
    const r=[.355,.288,.218,.159,.082][i]
    tube(wheel,c,0,0,0,r,r,.215+i*.015,16).rotation.x=half
  }
  for(const s of [-1,1])for(let i=0;i<6;i++){
    const a=i*TAU/6
    tube(wheel,steel,.123*Math.sin(a),.123*Math.cos(a),s*.133,.018,.018,.027,6).rotation.x=half
  }
}

function lights(root:T.Group,x:number,z:number,front:boolean){
  const s=front?1:-1
  block(root,ink,x,.418,z,.069,.214,.378)
  block(root,front?chalk:rust,x+.04*s,.418,z,.052,.163,.282)
  block(root,gold,x+.048*s,.418,z+Math.sign(z)*.149,.052,.167,.066)
}

function minibus(root:T.Group){
  base(root,'road',6.07,3.338)
  const blue=0x176fb2
  block(root,ink,0,-.086,0,4.883,.151,1.942)
  block(root,0x485255,0,-.009,0,4.868,.019,2.006)
  for(const side of [-1,1]){
    const z=side*1.003
    block(root,blue,0,.077,z,4.904,.321,.186)
    for(const x of [-1.72,1.701]){
      wheel(root,x,z*1.054)
      block(root,ink,x,.104,z*.913,.745,.328,.16)
    }
    for(const [i,x] of [-1.822,-.97,-.118,.734].entries())seat(root,x,side*.597,i%2?0x126e77:0x1f5484)
    seat(root,1.571,.559*side,ink)
    block(root,ink,0,.015,z*1.141,1.336,.077,.166)
    const windshield=panel(root,half)
    rod(windshield,ink,[2.205,.922,z],[2.199,1.047,z*1.242],.027)
    block(windshield,ink,2.19,1.08,z*1.268,.103,.236,.189)
    block(windshield,steel,2.132,1.08,z*1.268,.022,.169,.154)
  }
  dashboard(root,2.237,-.511,false)
  block(root,ink,2.241,.39,.5,.293,.785,.951)
  block(root,0x476073,2.213,.834,.503,.378,.107,1.009)
  for(const x of [-2.425,2.425])block(root,0x293a41,x,.047,0,.24,.152,2.25)
  const grill=panel(root,half)
  const rear=panel(root,-half)
  for(const side of [-1,1]){
    lights(grill,2.462,side*.701,true)
    lights(rear,-2.466,side*.755,false)
  }
  for(let i=0;i<4;i++)block(grill,ink,2.44,.281+i*.07,0,.06,.036,.771)
  for(let i=0;i<6;i++)block(root,steel,(i-2.5)*.651,.007,0,.551,.013,.043)
  cabin(root,false)
}

function taxi(root:T.Group){
  base(root,'road',5.33,3.764)
  const sky=0x1696c3
  block(root,ink,-.385,-.078,0,3.278,.133,2.031)
  block(root,0x505052,-.377,-.009,0,3.286,.019,1.987)
  block(root,sky,-.387,.068,0,3.324,.166,2.115)
  for(const sign of [-1,1]){
    const z=sign*.998
    wheel(root,-1.31,z*1.116)
    block(root,sky,-1.279,.318,z*.903,1.405,.482,.345)
    block(root,sky,-1.985,.319,z*.883,.125,.514,.348)
    lights(root,-2.054,z*.886,false)
    const hood=panel(root,sign>0?0:Math.PI)
    block(hood,ink,-1.52,1.014,z,1.098,1.582,.135)
    block(hood,ivory,-1.52,.618,z*1.007,1.119,.117,.149)
    block(hood,ink,-.431,1.787,z,3.323,.124,.134)
    rod(hood,ivory,[.782,.301,z*.829],[.778,1.788,z],.046)
    for(let i=0;i<4;i++)block(hood,teal,-1.657+i*.181,1.092,z*.931,.116,.667,.039)
    block(root,ink,-.091,.092,z*1.135,1.083,.08,.246)
    block(root,ivory,-.091,.137,z*1.213,1.081,.023,.033)
  }
  const rear=panel(root,-half)
  block(rear,ink,-2,1.004,0,.15,1.705,2.092)
  block(rear,0x407286,-1.916,1.365,0,.039,.524,1.412)
  for(const z of [-.531,0,.531])seat(root,-1.48,z,0xb34029,.522)
  seat(root,.108,0,ink,.845)
  for(const sign of [-1,1]){
    rod(root,steel,[.43,.664,sign*.669],[.433,.201,sign*.661],.034)
    rod(root,steel,[.433,.664,sign*.669],[.524,.665,sign*.889],.034)
  }
  wheel(root,1.525,0)
  block(root,sky,1.21,.504,0,.568,.754,1.218)
  block(root,ivory,1.21,.718,0,.601,.091,1.246)
  block(root,sky,1.534,.564,0,.702,.108,.358)
  tube(root,ink,1.728,.723,0,.202,.202,.271,12).rotation.z=half
  tube(root,chalk,1.876,.723,0,.159,.159,.03,12).rotation.z=half
  const screen=panel(root,half)
  for(const sign of [-1,1]){
    rod(screen,ink,[1.386,.831,sign*.531],[1.152,1.774,sign*1.002],.064)
    rod(screen,ink,[1.261,1.098,sign*.657],[1.276,1.396,sign*.932],.028)
    stone(screen,ink,1.277,1.427,sign*.927,.048,.145,.129,true)
    stone(screen,steel,1.245,1.427,sign*.927,.023,.123,.107,true)
  }
  block(screen,ink,1.156,1.77,0,.16,.11,2.122)
  block(screen,gold,1.105,1.891,0,.249,.149,.578)
  block(root,ink,.981,.963,0,.32,.191,.761).rotation.z=.279
  rod(root,steel,[.948,.799,0],[.682,.987,0],.061)
  rod(root,steel,[.681,.982,-.503],[.681,.982,.503],.039)
  for(const sign of [-1,1]){
    rod(root,ink,[.681,.982,sign*.379],[.681,.982,sign*.611],.051)
    tube(root,sign===1?gold:steel,.868,1.034,sign*.135,.079,.079,.048,12).rotation.z=.291
  }
}

export function lakeInterior(kind:Place,year:number):T.Group{
  const root=new T.Group()
  root.name=kind
  switch(kind){
    case 'market':bazaar(root);break
    case 'wharf':dock(root,year);break
    case 'ferry':launch(root);break
    case 'sailboat':sail(root);break
    case 'tankwa':reeds(root);break
    case 'bus':minibus(root);break
    case 'taxi':taxi(root);break
  }
  return root
}
