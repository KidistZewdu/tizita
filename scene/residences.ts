import * as T from 'three'
import { block, group, part, rod, stone, tube, TAU } from './shapes.ts'

type Home='tukul'|'cottage'|'apartment'|'solar'
type Palette={accent:number;deep:number;warm:number;gold:number}
const ink=0x342730,timber=0x603627,cedar=0x985332,oak=0xc58145,reed=0xf0b967,
      cream=0xffeac0,milk=0xfff7df,clay=0xc45932
const palettes:Palette[]=[
  {accent:0x177c78,deep:0x17484d,warm:0xd54a2e,gold:0xffac2d},
  {accent:0x266c96,deep:0x263c58,warm:0xc6303d,gold:0xf7b140},
  {accent:0x41855b,deep:0x214c45,warm:0xc05230,gold:0xffb52e},
  {accent:0x407e83,deep:0x273f53,warm:0x9a3842,gold:0xe99c2f}
]
const halfPi=Math.PI/2
const sides=[-1,1]

// Coloured wedges follow the slope of a basket. The same weave works on
// the conical lid of a mesob and on the shallow trays hanging on the walls.
function coils(g:T.Group,p:Palette,y:number,r:number,h:number,top:number,n=36){
  const tones=[reed,p.deep,cream,p.warm,p.gold,p.accent,ink]
  const strips=tones.map(()=>[] as number[])
  const ring=(i:number,v:number)=>{
    const a=i*TAU/n,b=r+(top-r)*v
    return [Math.sin(a)*b,y+h*v,Math.cos(a)*b]
  }
  for(const [lo,hi,color] of [[0,.08,1],[.08,.17,4],[.17,.24,3],[.24,.76,-1],[.76,.83,1],[.83,.93,4],[.93,1,3]]){
    for(let i=0;i<n;i++){
      const a=ring(i,lo),b=ring(i+1,lo),c=ring(i+1,hi),d=ring(i,hi)
      if(color>=0)strips[color].push(...a,...b,...c,...c,...d,...a)
      else{
        const v=ring(i+.5,(lo+hi)*.5),k=i%4<2?3:5
        strips[k].push(...a,...b,...v,...d,...v,...c)
        strips[i%2?2:0].push(...a,...v,...d,...b,...c,...v)
      }
    }
  }
  strips.forEach((pos,i)=>{
    if(!pos.length)return
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    part(g,geo,tones[i],0,0,0)
  })
}

function mesob(g:T.Group,p:Palette,x:number,z:number){
  const m=group(g,x,.004,z)
  tube(m,timber,0,.031,0,.278,.3,.062,24)
  coils(m,p,.06,.282,.21,.13,24)
  tube(m,reed,0,.31,0,.127,.15,.15,20)
  tube(m,p.deep,0,.29,0,.151,.151,.047,20)
  tube(m,p.warm,0,.34,0,.153,.145,.038,20)
  coils(m,p,.372,.122,.215,.461)
  tube(m,reed,0,.6,0,.473,.465,.047,36)
  tube(m,timber,0,.634,0,.466,.473,.023,36)
  coils(m,p,.645,.465,.263,.061)
  tube(m,p.gold,0,.939,0,.056,.063,.068,12)
  stone(m,p.warm,0,.986,0,.078,.061,.078)
}

function tray(g:T.Group,p:Palette,x:number,y:number,r:number){
  const t=group(g,x,y,.127)
  t.rotation.x=halfPi
  t.scale.setScalar(r)
  tube(t,oak,0,0,0,1,.92,.09,32)
  coils(t,p,.047,1,.061,.44,28)
  tube(t,p.deep,0,.106,0,.453,.453,.025,32)
  tube(t,cream,0,.122,0,.355,.355,.012,32)
  tube(t,p.warm,0,.13,0,.252,.252,.01,8)
  tube(t,p.gold,0,.139,0,.151,.151,.012,8)
}

// Small coffee service with a flared clay pot, loop handle, and six cups.
function buna(g:T.Group,p:Palette,x:number,y:number,z:number){
  const set=group(g,x,y,z)
  block(set,oak,0,.023,0,.875,.043,.482)
  for(const s of sides){
    block(set,timber,.424*s,.048,0,.032,.071,.482)
    block(set,timber,0,.048,.23*s,.855,.068,.025)
  }
  const pot=group(set,-.244,.044,-.014,.15)
  tube(pot,p.deep,0,.016,0,.098,.118,.032,14)
  stone(pot,ink,0,.154,0,.144,.145,.144,true)
  tube(pot,0x51342d,0,.232,0,.073,.124,.092,14)
  tube(pot,0x281e26,0,.191,0,.135,.133,.019,14)
  tube(pot,ink,0,.313,0,.033,.068,.226,14)
  tube(pot,0x512e25,0,.423,0,.057,.036,.05,14)
  tube(pot,0x20151e,0,.45,0,.042,.042,.008,14)
  for(let i=0;i<3;i++)tube(pot,i===1?p.warm:reed,0,.296+i*.02,0,.059-.003*i,.06-.003*i,.009,14)
  const loop=[[.087,.128],[.17,.165],[.198,.251],[.156,.32],[.039,.328]]
  for(let i=1;i<loop.length;i++)rod(pot,ink,[...loop[i-1],0],[...loop[i],0],.018)
  rod(pot,ink,[-.09,.177,0],[-.198,.317,0],.035)
  for(let i=0;i<3;i++)for(const s of sides){
    const u=.014+i*.154,v=s*.104
    tube(set,milk,u,.056,v,.07,.053,.018,12)
    tube(set,milk,u,.105,v,.049,.031,.081,12)
    tube(set,p.warm,u,.131,v,.05,.048,.011,12)
    tube(set,ink,u,.146,v,.039,.039,.004,12)
  }
}

function vase(g:T.Group,c:number,x:number,y:number,z:number,h:number){
  const v=group(g,x,y,z)
  v.scale.setScalar(h)
  tube(v,c,0,.27,0,.415,.266,.54,12)
  tube(v,c,0,.664,0,.167,.415,.25,12)
  tube(v,c,0,.891,0,.193,.158,.218,12)
  tube(v,reed,0,.491,0,.421,.397,.049,12)
  tube(v,cream,0,.403,0,.387,.373,.03,12)
  tube(v,ink,0,1,0,.141,.141,.01,12)
}

function plant(g:T.Group,x:number,y:number,z:number,size:number,c=clay){
  const pot=group(g,x,y,z)
  pot.scale.setScalar(size)
  tube(pot,c,0,.197,0,.25,.17,.394,12)
  tube(pot,reed,0,.345,0,.26,.251,.054,12)
  tube(pot,timber,0,.39,0,.229,.229,.025,12)
  for(let i=0;i<13;i++){
    const blade=group(pot,0,.38,0,i*2.4)
    const h=.26+(i%4)*.16+.022*i,r=.43-.024*i
    rod(blade,0x3e6b35,[0,0,0],[r*.67,h*.7,0],.017)
    const leaf=stone(blade,[0x337455,0x89ac46,0x49874d,0x245b46][i%4],r*.73,h*.73,0,.069,.395*Math.hypot(r,h),.127)
    leaf.rotation.z=-Math.atan2(r,h)
  }
}

// Layered wool panels and small repeated diamonds sit just above the boards.
function rug(g:T.Group,p:Palette,x:number,z:number,w:number,d:number){
  const r=group(g,x,0,z)
  r.scale.set(w/3,1,d/2)
  for(const [i,c] of [p.deep,p.gold,p.warm,cream,p.deep,p.accent].entries()){
    const inset=[0,.038,.072,.208,.242,.281][i]
    block(r,c,0,.008+i*.003,0,3-2*inset,.016,2-2*inset)
  }
  function diamond(x:number,z:number,size:number,y:number,c:number){
    block(r,c,x,y,z,size,.003,size).rotation.y=Math.PI/4
  }
  for(const s of sides){
    for(let k=-7;k<=7;k++)diamond(k*.184,s*.858,.081,.024,k%2?cream:p.gold)
    for(let k=-4;k<=4;k++)diamond(s*1.36,k*.184,.081,.024,k%2?cream:p.gold)
    for(let k=0;k<24;k++)block(r,k%4?cream:p.deep,s*1.538,.006,(k-11.5)*.079,.091,.012,.028)
  }
  for(let k=-1;k<=1;k++){
    const a=k*.81
    for(const [j,c] of [cream,p.warm,p.deep,p.gold,cream].entries())diamond(a,0,.594-j*.114,.033+j*.003,c)
    for(const s of sides)for(const u of sides)diamond(a+s*.265,u*.48,.108,.033,cream)
  }
}

function threshold(g:T.Group,p:Palette,z:number){
  const mat=group(g,0,.009,z)
  block(mat,cedar,0,0,0,1.048,.016,.444)
  for(let j=0;j<11;j++){
    block(mat,j%2?0xe6a761:reed,0,.011,.039*(j-5),1.032,.013,.034)
  }
  for(const s of sides){
    block(mat,p.deep,s*.406,.017,0,.063,.01,.441)
    block(mat,p.warm,s*.335,.017,0,.031,.01,.441)
  }
  for(let j=-1;j<=1;j++){
    block(mat,p.accent,j*.198,.018,0,.121,.01,.121).rotation.y=Math.PI/4
    block(mat,cream,j*.198,.024,0,.068,.008,.068).rotation.y=Math.PI/4
  }
}

// A shallow relief behind the mullions keeps lake, hills and sun separated
// in depth at close range; the narrow reveals hide the edges at oblique angles.
function view(g:T.Group,p:Palette,w:number,v:number,h:number,shutters:boolean,west:boolean){
  const sill=group(g,0,v,0)
  const m=Math.max(2,Math.round(w/.77))
  const backdrop=group(sill,0,0,-.053)
  backdrop.scale.set(w,h,1)
  block(backdrop,0x95d9df,0,.5,-.035,1,1,.023)
  block(backdrop,0xffdda0,0,.435,-.02,1,.154,.014)
  if(west){
    const x=w*(.5-.5/m)
    tube(sill,0xffeb99,x,.672*h,-.052,.109*h,.109*h,.012,24).rotation.x=halfPi
  }
  for(let j=0;j<2;j++){
    const verts:number[]=[]
    const edge=(i:number)=>[i/16-.5,.433-.102*j+.056*Math.cos(i*.75+j*2)+.059*Math.sin(i*2+j*3),j*.018+.024]
    for(let i=0;i<16;i++){
      const a=edge(i),b=edge(i+1)
      verts.push(...a,a[0],.184,a[2],...b,...b,a[0],.184,a[2],b[0],.184,b[2])
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    part(backdrop,geo,j?0x4f9482:0x74b1a7,0,0,0)
  }
  block(backdrop,0x348d9b,0,.118,.049,1,.236,.008)
  for(let j=0;j<8;j++)block(backdrop,j%2?0x97dcce:0xe2ecc3,-.42+j*.12,.088+.057*Math.cos(j*3),.062,.133,.018,.009)
  if(!west)for(const s of sides){
    const x=s*.354
    rod(backdrop,0x78522e,[x,.04,.086],[x-.036,.398,.086],.018)
    stone(backdrop,0x396c42,x,.419,.096,.139,.112,.017)
    stone(backdrop,0x568c44,x-.034,.474,.101,.089,.123,.023)
    stone(backdrop,0x94af47,x+.059,.463,.108,.082,.077,.021)
  }
  for(const s of sides){
    block(sill,timber,s*w*.498,h/2,.02,.081,h+.08,.207)
    if(shutters){
      const sh=group(sill,s*w*.5,h/2,.122,s*-.17)
      block(sh,p.deep,s*.134,0,0,.262,h+.033,.055)
      for(let i=0;i<7;i++){
        block(sh,p.accent,s*.136,(i-3)*h/7,.035,.203,h/8,.054).rotation.x=-.22
      }
    }
  }
  block(sill,cedar,0,h,.047,w+.154,.084,.25)
  block(sill,oak,0,0,.07,w+.196,.101,.286)
  for(let i=1;i<m;i++)block(sill,timber,w*(i/m-.5),h/2,.049,.047,h,.074)
  block(sill,timber,0,.828*h,.051,w,.038,.074)
}

function wall(root:T.Group,p:Palette,a:number,r:number,w:number,finish:number,opening:'plain'|'window'|'door',offset=0,width=1.52,traditional=false){
  const g=group(root,Math.sin(a)*r,0,Math.cos(a)*r,a+Math.PI)
  g.userData.wall=a
  const H=2.75,door=opening==='door',aperture=opening!=='plain'
  const v=traditional?1.146:.996,h=traditional?.826:1.182
  const panel=(x:number,y:number,l:number,height:number)=>{
    block(g,finish,x,y+height/2,0,l,height,.15)
  }
  if(aperture){
    const left=offset-width/2+w/2,right=w-left-width
    panel((left-w)/2,0,left,H)
    panel((w-right)/2,0,right,H)
    const high=door?2.15:v+h
    panel(offset,high,width,H-high)
    const frame=group(g,offset,0,0)
    if(door){
      block(frame,timber,0,1.075,0,width,2.15,.095)
      for(let i=0;i<6;i++)block(frame,i%2?oak:cedar,(i-2.5)*width/6,1.065,.05,width/6-.01,2.08,.039)
      for(const s of sides){
        block(frame,timber,s*width*.5,1.085,.08,.094,2.17,.111)
        block(frame,timber,0,1.1+s*.71,.081,width,.091,.047)
      }
      block(frame,timber,0,2.173,.075,width+.229,.152,.189)
      stone(frame,p.gold,width*.263,.985,.163,.065,.065,.065)
    }else{
      panel(offset,0,width,v)
      view(frame,p,width,v,h,traditional,a===Math.PI)
    }
  }else panel(0,0,w,H)
  block(g,timber,0,.094,.074,w,.188,.075)
  block(g,oak,0,.181,.089,w,.053,.061)
  block(g,timber,0,H-.065,0,w+.023,.148,.192)
  block(g,traditional?reed:p.accent,0,H-.191,.079,w,.056,.033)
  if(traditional){
    for(const s of sides)tube(g,cedar,s*(w/2-.029),1.37,.018,.059,.079,2.74,7)
    const count=Math.round(w/.192)
    for(let i=0;i<count;i++)block(g,i%2?p.deep:p.warm,((i+.5)/count-.5)*w,2.436,.079,.093,.093,.024).rotation.z=Math.PI/4
  }
  return g
}

function cottageShell(g:T.Group,p:Palette,kind:Home,study:boolean,variant:number){
  const modern=kind!=='cottage'
  for(const [i,c] of [ink,timber,oak].entries())block(g,c,0,-.233+i*.089,0,5.96+i*.077,.092,5.16+i*.077)
  block(g,timber,0,-.042,0,6,.048,5.2)
  for(let i=0;i<17;i++){
    const split=.56+(i*11%7)*.74
    const palette=modern?[0xcc945d,0xe0a96b,0xd69d65]:[0xae6b43,0xc1844b,0xc07849]
    block(g,palette[i%3],-3+split/2,-.015,(i-8)*5.2/17,split-.009,.03,5.2/17-.006)
    block(g,palette[(i+2)%3],split/2,-.015,(i-8)*5.2/17,6-split-.009,.03,5.2/17-.006)
  }
  threshold(g,p,2.091)
  const finish=modern?0xf1dbb8:0xf3c687
  const back=wall(g,p,Math.PI,2.527,6,finish,'window',modern?-.98:-.567,modern?2.58:1.55,!modern)
  const left=wall(g,p,-halfPi,2.926,5.052,modern?p.deep:0xe5aa78,'window',1.535,1.254,!modern)
  const right=wall(g,p,halfPi,2.926,5.052,finish,'window',-1.252,1.45,!modern)
  const front=wall(g,p,0,2.527,6,finish,'door',0,.974)
  // Carved wall plates above the sofa and in the entrance.
  tray(left,p,-.759,1.629,.532)
  tray(left,p,.067,1.816,.286)
  tray(left,p,-1.594,1.389,.303)
  tray(right,p,.364,1.767,.314)
  for(const s of sides)tray(front,p,s*1.637,1.588,.375)
  if(!modern)tray(back,p,-2.093,1.624,.446)
  const shelf=group(back,1.643,0,0)
  if(study){
    for(const y of [1.57,2.16])block(shelf,timber,0,y,.222,1.965,.063,.326)
    books(shelf,p,-.745,1.607,.251,6)
    vase(shelf,clay,.533,1.608,.248,.408)
    plant(shelf,-.592,2.194,.24,.328,cream)
    books(shelf,p,.008,2.194,.251,7)
  }else{
    block(shelf,timber,0,1.648,.219,2.15,.079,.347)
    for(let i=0;i<5;i++){
      const x=.42*(i-2)
      vase(shelf,[p.warm,p.deep,cream,clay,p.accent][i],x,1.688,.257,.285+.065*((variant+i)%3))
    }
    for(const s of sides)block(shelf,timber,s*.864,1.514,.184,.057,.073,.314).rotation.x=-.77
  }
}

function tukulShell(g:T.Group,p:Palette){
  const n=12,a=Math.PI/n
  for(const [i,c] of [ink,timber,oak,0xcf9459].entries()){
    const r=2.96+i*.041
    tube(g,c,0,-.245+i*.07,0,r,r,.07,n).rotation.y=a
  }
  threshold(g,p,2.31)
  for(let i=0;i<n;i++){
    const opening=i===0?'door':i%3===0?'window':'plain'
    const panel=wall(g,p,i*TAU/n,2.925*Math.cos(a),5.85*Math.sin(a)+.04,
      i%2?0xf1c787:0xeabc79,opening,0,i===0?.93:.783,true)
    if([1,5,7,10].includes(i))tray(panel,p,0,1.596,.462)
    else if(i===8||i===4){
      block(panel,timber,0,1.31,.22,1.089,.082,.284)
      for(let j=0;j<3;j++)vase(panel,[clay,p.deep,0xd98838][j],.333*(1-j),1.351,.228,j===1?.403:.3)
    }
  }
}

function books(g:T.Group,p:Palette,x:number,y:number,z:number,count:number){
  for(let i=0;i<count;i++){
    const h=.19+.036*(i*3%4)
    block(g,[p.deep,p.warm,oak,p.accent,p.gold][i%5],x+i*.094,y+h/2,z,.089,h,.164)
    block(g,cream,x+i*.094,y+h-.047,z+.084,.085,.015,.009)
  }
}

function stool(g:T.Group,p:Palette,x:number,z:number,k=0){
  const s=group(g,x,.028,z,k*.72)
  tube(s,cedar,0,.325,0,.252,.251,.068,12)
  tube(s,k%2?p.deep:p.warm,0,.373,0,.225,.241,.057,12)
  tube(s,p.gold,0,.401,0,.194,.197,.011,12)
  tube(s,p.accent,0,.409,0,.155,.155,.007,12)
  for(let i=0;i<3;i++){
    const a=i*TAU/3,u=Math.sin(a),v=Math.cos(a)
    rod(s,timber,[u*.218,-.029,v*.218],[u*.132,.3,v*.132],.046)
  }
}

function frame(g:T.Group,w:number,h:number,d:number,offset=0){
  for(const s of sides)for(const t of sides){
    block(g,timber,s*(w/2-.083),h/2+offset,t*(d/2-.081),.093,h,.092)
  }
  block(g,cedar,0,h-.037+offset,0,w,.093,d)
  block(g,oak,0,h+.018+offset,0,w+.036,.037,d+.036)
}

function coffee(g:T.Group,p:Palette,x:number,z:number,a:number,low=false){
  const c=group(g,x,.035,z,a)
  const h=low?.225:.371
  frame(c,1.21,h,.687)
  block(c,p.deep,0,h+.04,0,.67,.008,.696)
  for(const s of sides){
    block(c,p.accent,0,h-.059,s*.347,.67,.195,.012)
    block(c,p.gold,0,h-.113,s*.356,.67,.026,.011)
  }
  buna(c,p,.016,h+.045,0)
}

function pillow(g:T.Group,p:Palette,x:number,y:number,z:number,c:number,angle:number){
  const b=group(g,x,y,z)
  b.rotation.z=angle
  b.rotation.x=-.25
  block(b,c,0,0,0,.43,.43,.175)
  block(b,c,0,0,.082,.392,.392,.056)
  for(const [i,color] of [cream,p.deep,p.gold].entries()){
    const d=.258-.094*i
    block(b,color,0,0,.111+.009*i,d,d,.014).rotation.z=Math.PI/4
  }
}

function sofa(g:T.Group,p:Palette,x:number,z:number,yaw:number,n:number,c:number,short=false){
  const s=group(g,x,0,z,yaw)
  const w=.632*n+.17
  frame(s,w,.224,.752)
  block(s,c,0,.516,-.344,w,.629,.148)
  block(s,c,0,.278,0,w,.129,.824)
  for(let i=0;i<n;i++){
    const u=(i-(n-1)/2)*.628
    block(s,short?cream:c,u,.413,.049,.616,.153,.728)
    block(s,short?reed:p.deep,u,.365,.414,.612,.019,.01)
    block(s,short?0xe8c48a:c,u,.691,-.226,.615,.492,.209).rotation.x=-.125
  }
  for(const k of sides){
    block(s,short?oak:c,k*(w/2-.06),.441,0,.14,.455,.873)
    if(n>1)pillow(s,p,k*(w/2-.379),.701,.037,k>0?p.warm:p.gold,.132*k)
  }
  if(n===1)pillow(s,p,0,.701,.053,p.accent,-.124)
}

function bed(g:T.Group,p:Palette,x:number,z:number,yaw:number,w:number){
  const b=group(g,x,0,z,yaw)
  frame(b,w,.305,1.998)
  block(b,timber,0,.548,-.965,w+.074,.711,.096)
  block(b,oak,0,.878,-.944,w+.117,.081,.137)
  for(let i=0;i<8;i++)block(b,cedar,(i-3.5)*w/8,.683,-.905,w/9,.287,.05)
  block(b,milk,0,.423,.033,w-.04,.211,1.923)
  for(const s of sides){
    block(b,cream,s*w*.242,.598,-.642,w*.447,.144,.429).rotation.x=.096
    block(b,p.accent,s*w*.387,.681,-.642,.047,.012,.428).rotation.x=.096
  }
  block(b,p.deep,0,.541,.264,w+.017,.063,1.478)
  block(b,p.accent,0,.437,.268,w+.04,.224,1.469)
  block(b,cream,0,.591,-.337,w+.041,.068,.268)
  for(const [i,c] of [p.gold,p.warm,cream,p.warm,p.gold].entries()){
    block(b,c,0,.578,.483+i*.079,w+.031,.016,.076)
    for(const s of sides)block(b,c,s*(w*.5+.024),.44,.483+i*.079,.017,.275,.076)
  }
}

function kitchen(g:T.Group,p:Palette,traditional:boolean){
  const counter=group(g,1.645,0,-2.106)
  const col=traditional?cedar:p.accent
  block(counter,timber,0,.422,0,2.164,.812,.592)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.524
    block(counter,col,x,.451,.306,.507,.721,.058)
    block(counter,traditional?oak:p.deep,x,.427,.343,.422,.541,.018)
    block(counter,reed,x,.721,.375,.19,.032,.045)
  }
  block(counter,traditional?oak:0xffdda6,0,.862,0,2.23,.096,.684)
  block(counter,ink,.43,.929,.022,.91,.055,.551)
  for(const [i,x] of [.24,.655].entries()){
    tube(counter,timber,x,.969,.045,.155,.16,.036,16)
    tube(counter,i?clay:0x333642,x,1.068,.045,.151,.131,.169,16)
    tube(counter,i?0xe48b49:0x62626c,x,1.177,.045,.055,.172,.063,16)
    tube(counter,ink,x,1.23,.045,.048,.031,.072)
  }
  tube(counter,oak,-.549,.939,.047,.225,.198,.062,13)
  tube(counter,p.warm,-.549,.993,.047,.229,.215,.047,13)
  for(let i=0;i<7;i++){
    const a=i*TAU/6,r=i<6?.134:0
    stone(counter,[0xb4311e,0xc2c036,0xffaa2a][i%3],-.549+r*Math.sin(a),i<6?1.041:1.104,.047+r*Math.cos(a),.078,.086,.084,true)
  }
}

function workspace(g:T.Group,p:Palette){
  const desk=group(g,1.637,0,-2.013)
  frame(desk,2.103,.746,.818)
  block(desk,p.deep,.65,.474,0,.658,.508,.701)
  for(let i=0;i<3;i++){
    block(desk,oak,.65,.299+i*.154,.348,.61,.144,.062)
    block(desk,p.deep,.65,.299+i*.154,.387,.164,.036,.049)
  }
  const computer=group(desk,-.226,.786,0,-.072)
  block(computer,0x505d65,0,.017,0,.62,.031,.396)
  for(let i=0;i<4;i++)block(computer,ink,0,.033,-.114+i*.054,.543,.007,.045)
  block(computer,0xb3baba,0,.033,.132,.175,.007,.092)
  const screen=group(computer,0,.222,-.228)
  screen.rotation.x=-.166
  block(screen,ink,0,0,0,.62,.428,.039)
  block(screen,0x559894,0,0,.022,.57,.378,.013)
  block(screen,p.deep,0,-.12,.03,.57,.137,.009)
  tube(screen,0xffd38b,.1,.044,.039,.092,.092,.011,24).rotation.x=halfPi
  plant(desk,.747,.783,-.061,.49,p.deep)
  stool(g,p,1.344,-1.21,3)
}

function reading(g:T.Group,p:Palette,x:number,z:number){
  const lamp=group(g,x,0,z)
  tube(lamp,ink,0,.037,0,.204,.232,.073,16)
  tube(lamp,oak,0,.817,0,.035,.049,1.582)
  tube(lamp,p.gold,0,1.56,0,.206,.322,.386,14)
  tube(lamp,cream,0,1.375,0,.326,.333,.066,14)
  tube(lamp,timber,0,1.751,0,.214,.225,.05,14)
}

function tukul(g:T.Group,p:Palette,v:number){
  tukulShell(g,p)
  rug(g,p,.12,.01,2.585,2.219)
  bed(g,p,-1.801,-.215,.047,1.023)
  sofa(g,p,.06,-2.036,0,3,p.warm,true)
  mesob(g,p,.043,-.24)
  coffee(g,p,1.436,.619,-.235,true)
  stool(g,p,-.806,.949,v)
  stool(g,p,.63,1.288,v+1)
  stool(g,p,1.289,-.682,v+3)
  plant(g,2.133,0,-.829,1.005)
  vase(g,clay,-1.62,0,1.576,.813)
  vase(g,cedar,-1.91,0,1.056,.485)
  vase(g,0x924129,2.142,0,-.145,.524)
}

function cottage(g:T.Group,p:Palette,v:number){
  cottageShell(g,p,'cottage',false,v)
  rug(g,p,-.238,.337,2.752,2.26)
  bed(g,p,-2.03,-1.181,.023,1.374)
  sofa(g,p,-2.217,1.156,halfPi,3,p.warm,true)
  kitchen(g,p,true)
  const stand=group(g,-.432,0,-2.036)
  frame(stand,1.479,.723,.674)
  plant(stand,-.449,.762,0,.582,p.deep)
  books(stand,p,.104,.762,.038,5)
  stool(g,p,-.167,-1.164,v)
  coffee(g,p,-.315,.366,.195)
  mesob(g,p,1.553,-.392)
  stool(g,p,1.156,.974,v+1)
  plant(g,2.339,0,1.773,1.023,p.accent)
  vase(g,clay,2.387,0,.97,.726)
  vase(g,oak,2.21,0,.509,.421)
}

function flat(g:T.Group,p:Palette,kind:'apartment'|'solar',v:number){
  const study=kind==='solar',sleeping=v%2===1
  cottageShell(g,p,kind,study,v)
  rug(g,p,-.232,.338,3.135,2.076)
  if(study)workspace(g,p)
  else kitchen(g,p,false)
  if(sleeping){
    bed(g,p,-2.034,-1.185,0,1.347)
    const screen=group(g,-1.174,0,-1.67)
    block(screen,timber,0,.06,0,.119,.119,1.442)
    for(let i=0;i<8;i++)block(screen,oak,0,1.007,(i-3.5)*.194,.068,2.017,.068)
    block(screen,cedar,0,2.027,0,.127,.098,1.467)
    sofa(g,p,-2.247,1.11,halfPi,3,p.accent)
    plant(g,-.544,0,-1.91,.877,p.deep)
  }else{
    sofa(g,p,-2.19,.258,halfPi,4,p.accent)
    sofa(g,p,-.648,-1.828,0,3,p.accent)
    plant(g,-2.307,0,-1.864,1.063,p.warm)
    plant(g,-2.13,0,2.024,.62,p.deep)
  }
  reading(g,p,2.177,-.823)
  sofa(g,p,1.974,.221,-1.21,1,p.warm)
  const console=group(g,2.467,0,1.631,-halfPi)
  frame(console,1.206,.598,.486)
  block(console,p.deep,0,.27,0,1.043,.067,.425)
  books(console,p,-.398,.306,.074,6)
  vase(console,cream,.379,.639,.004,.372)
  plant(console,-.296,.639,0,.456,p.accent)
  coffee(g,p,-.477,.245,.07)
  stool(g,p,.946,1.079,v)
}

export function residence(kind:Home,seed:number,floor:number):T.Group{
  const root=new T.Group()
  const v=Math.abs(Math.floor(seed*11+floor*3))
  const palette=palettes[v%palettes.length]
  if(kind==='tukul')tukul(root,palette,v)
  else if(kind==='cottage')cottage(root,palette,v)
  else flat(root,palette,kind,v)
  return root
}
