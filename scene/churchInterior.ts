import * as T from 'three'
import { block, group, part, rod, stone, TAU, tube } from './shapes.ts'

const { sin, cos, PI } = Math
const oak = 0x713a2b, walnut = 0x482723, cedar = 0xa55a34, brass = 0xcd7922
const gold = 0xffbd45, paleGold = 0xffdc76, linen = 0xffebbd
const palettes = {
  church: { wall: 0xffdea5, face: 0x257369, trim: 0xb54628, dark: 0x204844, rug: 0xa52c23, tile: 0xe0a167 },
  narga:  { wall: 0xe7ba84, face: 0xa53b2b, trim: 0x1b6071, dark: 0x1b3956, rug: 0x235975, tile: 0xd4a977 },
  ura:    { wall: 0xc47846, face: 0x265785, trim: 0x006e63, dark: 0x183352, rug: 0xb33923, tile: 0xc18349 }
}
type Chapel = keyof typeof palettes
type Palette = typeof palettes[Chapel]

// Each wall and its fittings travel together when the camera cuts away a bay.
// The front face of each panel looks into the room along its local +Z axis.
function panel(room:T.Group, angle:number, radius:number) {
  const g = group(room, radius*sin(angle), 0, radius*cos(angle), angle+PI)
  g.userData.wall = angle
  return g
}

function vault(width:number, opening:number, rise:number, height:number, depth:number) {
  const outline = new T.Shape()
  outline.moveTo(-width*.5,0)
  for(let i=0;i<=12;i++) {
    const a=i*PI/12
    outline.lineTo(-cos(a)*opening*.5, sin(a)*rise)
  }
  outline.lineTo(width*.5,0)
  outline.lineTo(width*.5,height)
  outline.lineTo(-width*.5,height)
  outline.closePath()
  return new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false}).translate(0,0,-depth*.5)
}

// Gold fretwork raised above the painted panels. The arms and pointed ends
// fit inside a unit square so that both doors and smaller panels can use it.
function fret(g:T.Group,x:number,y:number,z:number,size:number,paint:number,center:number) {
  const boss=group(g,x,y,z)
  boss.scale.setScalar(size)
  for(let i=0;i<4;i++){
    const arm=group(boss,0,0,0)
    arm.rotation.z=i*PI/2
    block(arm,paint,0,.22,0,.086,.415,.04)
    block(arm,paint,0,.396,.005,.275,.074,.04)
    block(arm,paint,0,.47,.012,.086,.086,.047).rotation.z=PI/4
    block(arm,paint,.165,.165,.002,.42,.057,.033).rotation.z=-PI/4
  }
  block(boss,center,0,0,.035,.203,.203,.044).rotation.z=PI/4
  block(boss,paint,0,0,.066,.091,.091,.031).rotation.z=PI/4
}

function tiles(g:T.Group,kind:Chapel,p:Palette) {
  for(const [radius,y,h,color] of [[3,-.225,.11,0x392832],[2.976,-.155,.042,brass],
    [2.957,-.114,.055,oak],[2.932,-.064,.079,cedar],[2.91,-.023,.046,p.tile]]) {
    tube(g,color,0,y,0,radius,radius,h,40)
  }
  if(kind==='narga'){
    const tones=[0xd7aa77,0xe4bb89,0xe3b780,0xdca469]
    for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){
      if(Math.hypot(Math.abs(x)+.5,Math.abs(z)+.5)>4.8)continue
      block(g,tones[(4+x+z*z)%4],x*.608,.001,z*.608,.593,.01,.593)
    }
    return
  }
  // The short boards on the rim meet the circular plinth without overhang.
  const tones=kind==='ura' ? [0xc6854d,0xcd8d51,0xd6965b] : [0xd89d62,0xe8ac6a,0xe8af71]
  for(let i=-9;i<=9;i++) {
    const z=i*.292
    const reach=Math.sqrt(2.87**2-(Math.abs(z)+.146)**2)
    const n=Math.max(2,Math.ceil(reach*1.45))
    const step=2*reach/n
    const start=i%2===0 ? .65 : 1.08
    let left=-reach
    for(let j=0;j<n;j++){
      const right=j===n-1?reach:-reach+step*(j+start)
      block(g,tones[(i+j+12)%3],(left+right)*.5,.001,z,right-left-.009,.01,.283)
      left=right
    }
  }
}

// An inlaid woven runner and a round medallion lead toward the closed doors.
function carpets(g:T.Group,p:Palette,kind:Chapel) {
  block(g,p.dark,0,.012,0,1.4,.017,4.85)
  block(g,p.rug,0,.023,0,1.34,.009,4.81)
  for(const sign of [-1,1]){
    block(g,gold,sign*.63,.03,0,.039,.008,4.81)
    block(g,linen,sign*.52,.03,0,.019,.008,4.81)
    for(let i=0;i<19;i++){
      block(g,linen,(i-9)*.072,.02,sign*2.47,.028,.013,.115)
      block(g,i%2?linen:gold,sign*.576,.031,(i-9)*.257,.048,.009,.048).rotation.y=PI/4
    }
    for(let i=0;i<2;i++){
      const z=sign*(1.63+i*.524)
      for(const [k,color] of [p.dark,gold,p.face,linen].entries()){
        const w=.361-k*.087
        block(g,color,0,.031+k*.005,z,w,.006,w).rotation.y=PI/4
      }
    }
  }
  for(const [i,c] of [p.dark,gold,p.rug,linen,p.dark,p.rug].entries()){
    const r=[1.31,1.265,1.222,1.047,1.02,.978][i]
    tube(g,c,0,.04+i*.004,0,r,r,.009,48)
  }
  for(let i=0;i<32;i++) {
    const a=TAU*i/32
    const color=i%2?linen:gold
    block(g,color,sin(a)*1.135,.056,cos(a)*1.135,.093,.01,.093).rotation.y=a+PI/4
  }
  const count=kind==='ura'?12:8
  for(let i=0;i<count;i++) {
    const arm=group(g,0,0,0,TAU*i/count)
    for(const [k,c] of [gold,p.dark,linen,p.face].entries()){
      const w=.331-k*.055
      const diamond=block(arm,c,0,.065+k*.005,.611,kind==='ura'?w*.78:w,.006,w)
      if(kind!=='ura')diamond.rotation.y=PI/4
    }
  }
  for(const [k,c] of [p.dark,gold,p.face,linen,p.rug].entries()){
    const r=.432-k*.079
    tube(g,c,0,.081+k*.005,0,r,r,.007,8).rotation.y=PI/8
  }
}

function pendant(g:T.Group) {
  // A chain on a projecting beam suspends the small lamp away from the wall.
  block(g,oak,0,2.963,.255,.089,.119,.566)
  block(g,gold,0,2.962,.476,.097,.129,.042)
  rod(g,brass,[0,2.937,.477],[0,2.548,.477],.017)
  const lamp=group(g,0,2.438,.477)
  tube(lamp,gold,0,.115,0,.036,.137,.086,8)
  tube(lamp,0xffe096,0,-.033,0,.112,.143,.211,8)
  tube(lamp,brass,0,-.162,0,.167,.096,.077,8)
  tube(lamp,gold,0,-.204,0,.099,.036,.039,8)
  for(let i=0;i<6;i++) {
    const a=TAU*i/6
    rod(lamp,brass,[.146*sin(a),-.143,.146*cos(a)],[.115*sin(a),.079,.115*cos(a)],.011)
  }
  stone(lamp,paleGold,0,-.249,0,.026,.048,.026)
}

function brassStand(g:T.Group,x:number,z:number) {
  const stand=group(g,x,0,z)
  tube(stand,oak,0,.067,0,.167,.204,.118,8)
  tube(stand,gold,0,.16,0,.052,.184,.083,8)
  tube(stand,brass,0,.44,0,.047,.065,.542,8)
  for(const y of [.259,.59,.694])tube(stand,gold,0,y,0,.084,.083,.049,8)
  tube(stand,brass,0,.757,0,.224,.078,.119,12)
  tube(stand,gold,0,.844,0,.244,.245,.061,12)
  tube(stand,oak,0,.881,0,.217,.217,.019,12)
  for(let i=0;i<7;i++){
    const a=i*PI/3
    const r=i===6?0:.145
    const h=i===6?.335:.18+.033*(i%3)
    tube(stand,0xffeab0,sin(a)*r,.886+h*.5,cos(a)*r,.023,.025,h,7)
    stone(stand,0xff922c,sin(a)*r,.943+h,cos(a)*r,.029,.067,.028)
    stone(stand,0xffed86,sin(a)*r,.926+h,cos(a)*r+.009,.026,.042,.024)
  }
}

function drums(g:T.Group) {
  for(let i=0;i<2;i++){
    const drum=group(g,-1.919+i*.624,.506-i*.09,.35+i*.406,-.381+i*.428)
    drum.scale.setScalar(i===0?1:.821)
    drum.rotation.x=.271
    tube(drum,0x9f3520,0,0,0,.365,.282,.819,14)
    for(const s of [-1,1]){
      const r=s===1?.369:.286
      tube(drum,linen,0,s*.414,0,r,r,.056,14)
      tube(drum,0x743724,0,s*.378,0,r+.009,r+.009,.032,14)
      tube(drum,gold,0,s*.349,0,r,r,.027,14)
    }
    for(let j=0;j<14;j++){
      const a=j*TAU/14
      for(const s of [-1,1]) {
        const b=a+s*PI/14
        rod(drum,0xffd981,[.299*sin(a),-.392,.299*cos(a)],[.373*sin(b),.381,.373*cos(b)],.012)
      }
    }
    const strap=group(drum,0,0,0,-PI/3)
    for(const s of [-1,1])rod(strap,walnut,[0,.401*s,.363],[0,-.128,.517],.033)
  }
}

function bench(root:T.Group,p:Palette,kind:Chapel){
  const bench=group(root,1.937,0,.15,-PI/2-.074)
  const legs=kind==='narga'?0x9c6042:oak
  for(const x of [-.51,.51]){
    block(bench,legs,x,.05,0,.201,.081,.409)
    block(bench,legs,x,.217,0,.124,.343,.312)
    block(bench,brass,x,.332,0,.145,.027,.326)
  }
  block(bench,walnut,0,.275,0,1.16,.077,.093)
  block(bench,oak,0,.418,0,1.437,.093,.491)
  block(bench,cedar,0,.474,0,1.464,.032,.521)
  // Folded linen falls over the front edge of the seat.
  block(bench,linen,.158,.502,0,.478,.036,.524)
  block(bench,linen,.158,.391,.269,.478,.25,.025)
  for(let i=0;i<3;i++){
    const c=[p.face,gold,p.rug][i]
    block(bench,c,.158,.294+i*.036,.283,.481,.026,.009)
    block(bench,c,.158,.523,-.184+i*.036,.48,.009,.021)
  }
  for(let i=0;i<11;i++)block(bench,linen,-.062+i*.044,.248,.269,.022,.057,.018)
}

// Each leaf stays shut. Only the visitor-facing relief is modeled.
function door(g:T.Group,p:Palette,outer:boolean) {
  const panelColor=outer?oak:p.face
  block(g,walnut,0,1.174,.006,1.395,2.353,.16)
  for(const s of [-1,1]){
    const leaf=group(g,s*.299,0,.091)
    block(leaf,cedar,0,1.169,0,.578,2.295,.04)
    block(leaf,panelColor,0,1.169,.029,.51,2.222,.029)
    for(const y of [.224,.797,1.874,2.089]){
      block(leaf,walnut,0,y,.052,.531,.054,.024)
      for(const x of [-.195,.195])stone(leaf,gold,x,y,.069,.031,.033,.018)
    }
    for(let j=0;j<4;j++){
      const a=j*PI/2
      const diamond=group(leaf,0,.511,.046)
      diamond.rotation.z=a
      block(diamond,brass,0,.121,0,.089,.084,.039).rotation.z=PI/4
    }
    fret(leaf,0,1.366,.068,.441,gold,p.dark)
    stone(leaf,gold,-s*.183,.983,.079,.039,.039,.051)
    part(leaf,new T.TorusGeometry(.062,.012,4,12),brass,-s*.183,.93,.119)
    block(g,oak,s*.651,1.17,.091,.109,2.346,.093)
    block(g,gold,s*.651,1.17,.145,.024,2.302,.019)
  }
  block(g,p.dark,0,2.309,.111,1.49,.145,.111)
  block(g,gold,0,2.236,.158,1.493,.038,.049)
  for(let k=-4;k<=4;k++){
    block(g,k%2?gold:linen,k*.151,2.307,.172,.068,.068,.027).rotation.z=PI/4
  }
  block(g,0xebc48e,0,.052,.219,1.476,.106,.39)
  block(g,0xd4a274,0,.124,.157,1.342,.061,.218)
}

function textile(g:T.Group,p:Palette,i:number){
  // A gathered edge at the top casts a narrow shadow across the carved trim.
  const color=i%2?p.face:p.trim
  block(g,walnut,0,1.32,.01,1.241,1.844,.062)
  block(g,brass,0,1.32,.057,1.17,1.775,.051)
  block(g,color,0,1.32,.091,1.066,1.697,.035)
  block(g,p.dark,0,1.32,.112,.845,1.449,.022)
  block(g,color,0,1.32,.132,.764,1.369,.025)
  fret(g,0,1.333,.168,.628,linen,gold)
  for(const s of [-1,1]){
    block(g,gold,s*.462,1.32,.128,.021,1.642,.02)
    for(let j=-2;j<=2;j++){
      block(g,linen,j*.176,1.32+s*.767,.124,.069,.069,.028).rotation.z=PI/4
    }
  }
  for(let k=-4;k<=4;k++){
    block(g,k%2?brass:gold,k*.12,.397,.089,.047,.166,.053)
  }
}

function lightwell(g:T.Group,p:Palette) {
  // Small panes and inset timber tracery stand behind the arch.
  block(g,walnut,0,1.419,.026,1.065,1.619,.083)
  block(g,p.dark,0,1.418,.077,.973,1.512,.029)
  for(const x of [-1,0,1])for(const y of [-1,0,1]){
    const glass=x===0||y===0?0xffcd65:(x===y?0x67b6b6:0x6b99b6)
    block(g,glass,x*.305,1.418+y*.459,.108,.267,.414,.036)
    block(g,linen,x*.305,1.418+y*.459,.132,.146,.146,.015).rotation.z=PI/4
    block(g,p.trim,x*.305,1.418+y*.459,.146,.069,.069,.016).rotation.z=PI/4
  }
  for(const s of [-1,1]){
    block(g,gold,s*.469,1.415,.158,.029,1.522,.045)
    block(g,p.tile,0,1.415+s*.794,.119,1.241,.101,.273)
  }
}

function chapelWall(root:T.Group,kind:Chapel,year:number) {
  const p=palettes[kind],ura=kind==='ura',narga=kind==='narga'
  const n=10,r=2.639,w=2*r*Math.tan(PI/n)
  const arch=vault(w-.061,1.294,.535,.707,.195)
  for(let i=0;i<n;i++){
    const bay=panel(root,i*TAU/n,r)
    const entry=i===0||i===n/2
    block(bay,p.wall,0,1.481,-.081,w+.05,2.962,.163)
    if(narga)for(let j=0;j<10;j++){
      const offset=(i+j)%2?.123:-.156
      for(const side of [-1,1]){
        const width=w*.5+side*offset
        block(bay,(j+side+i)%3?0xd9a471:0xe4b482,side*(w-width)*.5,.147+.294*j,.012,width-.014,.275,.033)
      }
    }
    if(!entry){
      block(bay,p.dark,0,.144,.054,w,.292,.134)
      block(bay,brass,0,.301,.083,w,.043,.127)
      if(ura||i%3!==0)textile(bay,p,i)
      else lightwell(bay,p)
    }else door(bay,p,i===0)

    // The timber bays have corbelled headers. The two masonry arcades have
    // open spandrels, voussoirs and a separate contrasting central keystone.
    const column=ura?oak:narga?0xd3a270:linen
    if(ura){
      block(bay,oak,0,2.694,.174,w,.684,.283)
      block(bay,year<2000?brass:0xad452b,0,2.717,.328,w,.394,.039)
      for(let k=-4;k<=4;k++){
        block(bay,k%2?linen:gold,k*.181,2.705,.361,.124,.124,.036).rotation.z=PI/4
        block(bay,k%2?p.face:p.trim,k*.181,2.705,.384,.068,.068,.032).rotation.z=PI/4
      }
      for(const side of [-1,1]){
        block(bay,cedar,side*.631,2.263,.242,.14,.504,.189).rotation.z=side*.95
      }
    }else{
      part(bay,arch,narga?0xffdcaa:linen,0,2.343,.252)
      for(let j=-4;j<=4;j++){
        const a=j*PI/10
        const color=j===0?p.trim:j%2?p.tile:0xf7ce94
        block(bay,color,.705*sin(a),2.343+.589*cos(a),.353,.178,.106,.038).rotation.z=-a
      }
      if(!entry)block(bay,p.trim,0,2.512,.06,.829,.369,.061)
    }
    block(bay,p.dark,0,3.044,.042,w+.05,.116,.504)
    block(bay,brass,0,3.117,.042,w+.036,.043,.411)
    block(bay,ura?cedar:p.trim,0,3.176,.042,w+.036,.083,.396)
    for(const sign of [-1,1]){
      const x=sign*(w*.5-.086)
      block(bay,ura?cedar:p.tile,x,.146,.189,.217,.292,.323)
      block(bay,oak,x,.322,.189,.206,.065,.304)
      block(bay,column,x,1.28,.189,.156,1.854,.236)
      block(bay,ura?gold:p.tile,x,1.28,.314,.028,1.709,.02)
      block(bay,ura?p.face:p.tile,x,2.227,.189,.209,.112,.341)
      block(bay,ura?gold:column,x,2.308,.189,.241,.072,.368)
      for(const y of [.397,2.103])block(bay,brass,x,y,.189,.169,.059,.263)
    }
    if(i===1||i===4||i===6||i===9)pendant(bay)
  }
}


function belfry(root:T.Group) {
  block(root,0x392832,0,-.211,0,4,.138,4)
  block(root,brass,0,-.129,0,3.96,.036,3.96)
  block(root,oak,0,-.077,0,3.91,.078,3.91)
  for(let i=-6;i<=6;i++){
    block(root,[0xb86d3e,0xd58a4d,0xc67a42][(i+6)%3],0,-.021,i*.297,3.857,.042,.291)
    for(const side of [-1,1])tube(root,oak,side*1.49,.002,i*.297,.016,.016,.006,6)
  }
  const arch=vault(1.813,1.363,.672,.864,.32)
  for(let i=0;i<4;i++){
    const wall=panel(root,i*PI/2,1.771)
    for(const side of [-1,1]){
      const x=side*.901
      part(wall,arch,0xeac391,x,2.051,0)
      for(let j=-4;j<=4;j++){
        const a=j*PI/10
        block(wall,j%2?0xdb9c69:0xf4d6a7,x+.748*sin(a),2.051+.74*cos(a),.169,.217,.147,.056)
          .rotation.z=-a
      }
      block(wall,0x9f6a4e,x,.234,0,1.817,.473,.349)
      for(let k=0;k<3;k++)for(let j=-1;j<=1;j++){
        block(wall,(j+k)%2?0xc28b62:0xd8a06d,x+j*.581,.082+.154*k,.176,.566,.14,.036)
      }
      block(wall,0xffd392,x,.509,0,1.806,.122,.413)
    }
    for(let j=-1;j<=1;j++){
      const x=j*1.746
      for(let k=0;k<7;k++){
        block(wall,k%2?0xc78c61:0xe0ab79,x,.591+.21*k,0,.317,.211,.346)
      }
      block(wall,0xe7b789,x,1.946,0,.349,.18,.38)
      block(wall,0xf7d398,x,2.01,0,.439,.116,.427)
    }
    block(wall,oak,0,2.955,0,3.773,.101,.392)
    block(wall,0xc88b5f,0,3.066,0,3.822,.126,.414)
    block(wall,0xffd293,0,3.156,0,3.849,.079,.431)
  }

  const frame=group(root,0,0,-.28)
  for(const s of [-1,1]){
    const x=s*1.084
    block(frame,oak,x,1.399,0,.217,2.795,.246)
    block(frame,cedar,x,1.414,.132,.113,2.359,.022)
    block(frame,oak,x,.111,0,.287,.216,1.288)
    for(const d of [-1,1]){
      block(frame,oak,x,.573,d*.29,.124,1.086,.11).rotation.x=-.594*d
      block(frame,0x383c3f,x,2.688,d*.17,.109,.31,.047)
      stone(frame,brass,x,2.677,d*.196,.042,.048,.031)
    }
    block(frame,oak,x*.74,2.483,0,.122,.807,.115).rotation.z=s*.834
    for(const y of [.224,1.123,2.278])block(frame,0x3f3c38,x,y,0,.242,.079,.297)
  }
  block(frame,walnut,0,2.731,0,2.818,.208,.318)
  block(frame,cedar,0,2.826,0,2.813,.051,.326)
  block(frame,oak,0,2.493,0,.772,.175,.229)
  for(const side of [-1,1])block(frame,0x373333,side*.238,2.569,0,.061,.613,.354)
  // A turned bronze profile with a real flared lip and open mouth.
  const profile=[[.089,2.452],[.141,2.273],[.318,2.206],[.367,2.068],[.397,1.782],
    [.445,1.593],[.536,1.41],[.667,1.274],[.68,1.188],[.628,1.151],
    [.593,1.163],[.599,1.238],[.473,1.365],[.366,1.577],[.235,2.102],[.043,2.152]]
  part(frame,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),28),0xbb712a,0,0,0)
  for(const [r,y] of [[.381,2.07],[.392,1.983],[.549,1.402],[.662,1.287],[.67,1.194]]) {
    tube(frame,gold,0,y,0,r,r+.016,.037,28)
  }
  for(let i=0;i<16;i++){
    const band=group(frame,0,0,0,TAU*i/16)
    const mark=group(band,0,1.763,.408)
    mark.rotation.x=-.166
    block(mark,gold,0,0,0,.086,.086,.02).rotation.z=PI/4
    block(mark,oak,0,0,.015,.046,.046,.019).rotation.z=PI/4
  }
  rod(frame,0x463634,[0,2.22,0],[0,.994,0],.039)
  stone(frame,0x4f3932,0,1.018,0,.133,.149,.137,true)
  rod(frame,0xeab773,[0,1,0],[.496,.299,.46],.021)
  for(let i=0;i<5;i++){
    part(frame,new T.TorusGeometry(.109+.029*i,.018,4,24),0xd19755,.637,.021+.007*i,.531)
      .rotation.x=PI/2
  }
  rod(frame,0xeab773,[.496,.299,.46],[.447,.067,.573],.021)
  for(let i=0;i<2;i++){
    const ladder=group(root,-1.291+i*.388,0,-.923)
    ladder.rotation.x=-.201
    block(ladder,oak,0,1.328,0,.078,2.676,.086)
    if(i===0)for(let j=0;j<8;j++)block(ladder,cedar,.194,.203+j*.305,0,.432,.069,.075)
  }
}

/** Imagined public galleries. The painted doors remain closed at every angle. */
export function churchInterior(kind:Chapel|'tower',year:number):T.Group {
  const root=new T.Group()
  root.name=kind==='tower'?'Bell chamber':kind+' gallery'
  if(kind==='tower')belfry(root)
  else{
    const p=palettes[kind]
    tiles(root,kind,p)
    carpets(root,p,kind)
    chapelWall(root,kind,year)
    for(const side of [-1,1])brassStand(root,side*.99,-1.683)
    drums(root)
    bench(root,p,kind)
  }
  return root
}
