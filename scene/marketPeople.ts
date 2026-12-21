import * as T from 'three'
import { tube, stone, block, bake, rod, TAU } from './shapes.ts'
import { clothing } from './textiles.ts'

const white=0xfffbef, flax=0xeedfc3, gold=0xffbd42, ink=0x211521, green=0x145d53, red=0xba3530
const V=T.Vector3, axis=new V(0,1,0)
const skins=[0x9c5434,0x6b3522,0x7e4026]
const ease=(t:number,a:number,b:number)=>T.MathUtils.smoothstep(t,a,b)
const wave=(t:number,a:number,b:number)=>Math.sin(Math.PI*ease(t,a,b))

function portrait(look:number) {
  const g=new T.Group(),skin=skins[look]
  const man=look===2
  stone(g,skin,0,.136,.013,.148,.19,.151,true)
  stone(g,skin,0,.082,.057,.124,.125,.109,true)
  stone(g,skin,0,.096,.155,.026,.036,.033,true)
  stone(g,0x652d25,0,.039,.148,.036,.009,.011)
  for(const side of [-1,1]){
    stone(g,skin,side*.14,.111,.009,.024,.048,.033,true)
    stone(g,ink,side*.064,.134,.148,.014,.016,.009,true)
    stone(g,0xffe9ca,side*.061,.14,.155,.004,.004,.004)
    stone(g,ink,side*.066,.173,.146,.037,.008,.008).rotation.z=-.1*side
    if(!man){
      stone(g,gold,side*.155,.082,.02,.017,.016,.015)
      stone(g,gold,side*.155,.052,.02,.018,.027,.012)
    }
  }
  if(look===1){
    stone(g,white,0,.24,-.049,.191,.151,.185,true)
    stone(g,flax,0,.083,-.112,.18,.193,.1,true)
    tube(g,white,0,.256,.001,.162,.183,.07,16).rotation.x=.15
    tube(g,gold,0,.235,.005,.181,.18,.012,16).rotation.x=.15
  }else{
    stone(g,ink,0,.24,-.026,.166,.125,.166,true)
    stone(g,ink,0,.16,-.088,.142,.141,.112,true)
    if(man){
      for(let j=0;j<15;j++){
        const a=TAU*j/15
        stone(g,ink,.134*Math.cos(a),.277,-.02+.127*Math.sin(a),.047,.059,.048)
      }
      for(let j=-6;j<=6;j++){
        const a=j*.224
        stone(g,ink,.119*Math.sin(a),.006+.054*(1-Math.cos(a)),.025+.101*Math.cos(a),.031,.037,.027)
      }
    }else{
      stone(g,ink,0,.219,-.212,.14,.141,.143,true)
      for(let j=0;j<10;j++){
        const a=TAU*j/10
        stone(g,0x301d28,.121*Math.cos(a),.222+.122*Math.sin(a),-.229,.045,.044,.083)
      }
      for(let j=-5;j<=5;j++){
        const a=j*.275
        stone(g,j%2?0x34202a:ink,.135*Math.sin(a),.198+.073*Math.cos(a),.006+.068*Math.cos(a),.027,.056,.089,true).rotation.x=.36
      }
      tube(g,gold,0,.225,-.173,.116,.116,.018,18).rotation.x=Math.PI/2
    }
  }
  return bake(g,'Portrait')
}

function arm(root:T.Group,look:number,side:number) {
  const skin=skins[look],man=look===2
  const a=new T.Group(),b=new T.Group(),c=new T.Group()
  // Unit sleeves run from the proximal joint to the distal joint.
  tube(a,white,0,.5,0,.066,.087,1,10)
  stone(a,white,0,0,0,.09,.29,.09,true)
  tube(b,flax,0,.5,0,.05,.068,1,10)
  stone(b,flax,0,0,0,.067,.23,.067)
  for(const [i,color] of (man?[white,flax,white]:[green,gold,red,white,gold,green]).entries()){
    tube(b,color,0,.732+i*.044,0,.056,.057,.046,10)
  }
  stone(c,skin,0,0,0,.046,.037,.074,true)
  stone(c,skin,-side*.032,.023,.014,.025,.025,.042)
  const upper=bake(a,'Shoulder'),lower=bake(b,'Cuff'),hand=bake(c,'Palm')
  root.add(upper,lower,hand)
  const start=new V(side*(man?.231:.211),1.395,0),elbow=new V(),wrist=new V()
  const direction=new V(),bend=new V(),delta=new V()
  function place(mesh:T.Mesh,p:T.Vector3,q:T.Vector3){
    mesh.position.copy(p)
    mesh.scale.y=delta.subVectors(q,p).length()
    mesh.quaternion.setFromUnitVectors(axis,delta.normalize())
  }
  function reach(target:T.Vector3){
    // Analytic two-link reach. The bend points down and slightly out,
    // keeping the elbow outside the wrap as the hand reaches forward.
    direction.subVectors(target,start)
    const d=T.MathUtils.clamp(direction.length(),.025,.661)
    direction.normalize()
    wrist.copy(start).addScaledVector(direction,d)
    bend.set(side*.42,-1,-.32)
    bend.addScaledVector(direction,-direction.dot(bend)).normalize()
    const along=(d*d+.312**2-.352**2)/(2*d)
    elbow.copy(start).addScaledVector(direction,along)
      .addScaledVector(bend,Math.sqrt(Math.max(0,.312**2-along**2)))
    place(upper,start,elbow)
    place(lower,elbow,wrist)
    hand.position.copy(wrist)
    hand.rotation.y=side*-.35
  }
  return {reach,hand}
}

function figure(scene:T.Scene,look:number){
  const root=new T.Group(),body=new T.Group(),skin=skins[look]
  root.name=['Shopper in a kemis','Vendor in a netela','Seller in a gabi'][look]
  scene.add(root)
  body.add(clothing(look,true,true))
  tube(body,skin,0,1.467,0,.082,.107,.17,12)
  if(look===0){
    for(let i=-7;i<=7;i++){
      const a=i*.207
      stone(body,gold,.11*Math.sin(a),1.48-.095*Math.cos(a),.012+.136*Math.cos(a),.01,.01,.01)
    }
    stone(body,gold,0,1.373,.156,.024,.03,.011)
  }
  const cloth=bake(body,root.name+' fabric'),head=portrait(look)
  head.position.y=1.475
  const left=arm(root,look,-1),right=arm(root,look,1)
  root.add(cloth,head)
  const feet=[-1,1].map(side=>{
    const g=new T.Group()
    stone(g,0x412526,0,.039,.032,.066,.037,.129,true)
    stone(g,skin,0,.068,.03,.059,.047,.115,true)
    block(g,0x613427,0,.096,.083,.116,.024,.062)
    const shoe=bake(g,'Sandal')
    shoe.position.x=side*.104
    root.add(shoe)
    return shoe
  })
  // Flex only the lower skirt. Every vertex of the woven border follows
  // the same curve, even at the seams between adjoining coloured threads.
  const position=cloth.geometry.getAttribute('position') as T.BufferAttribute
  const rest=position.array.slice()
  if(look===0)position.setUsage(T.DynamicDrawUsage)
  function walk(phase:number,amount:number){
    feet.forEach((foot,i)=>{
      const a=phase+i*Math.PI
      foot.position.z=Math.sin(a)*.185*amount
      foot.position.y=Math.max(0,Math.cos(a))**2*.087*amount
      foot.rotation.x=-.13*Math.cos(a)*amount
    })
    const swing=amount*Math.sin(phase)
    for(let k=0;k<rest.length;k+=3){
      const y=rest[k+1]
      if(y>=.85)continue
      const f=1-y/.85
      position.array[k+2]=rest[k+2]-rest[k]*swing*f*f*.32
      position.array[k+1]=y+Math.abs(swing)*f*f*.023
    }
    position.needsUpdate=true
  }
  return {root,head,left,right,walk}
}

function orange(g:T.Group,x:number,y:number,z:number){
  stone(g,0xff7511,x,y,z,.093,.086,.093,true)
  rod(g,0x663a24,[x,y+.074,z],[x+.012,y+.112,z],.008)
  stone(g,0x488743,x+.045,y+.103,z,.05,.012,.026).rotation.z=.19
}

function fruitBasket(){
  const g=new T.Group()
  tube(g,0xb65e28,0,.075,0,.222,.132,.155,20)
  for(let j=0;j<7;j++){
    const r=.146+.013*j
    tube(g,[0xe2963a,green,0xfad880,red,0xffbc55,green,0xe2963a][j],0,.018+j*.022,0,r+.009,r,.02,24)
  }
  for(let j=0;j<5;j++)orange(g,.139*Math.sin(j*TAU/5),.18,.139*Math.cos(j*TAU/5))
  orange(g,0,.244,0)
  return bake(g,'Basket of oranges')
}

export function marketPeople(scene:T.Scene){
  const shopper=figure(scene,0),seller=figure(scene,2),vendor=figure(scene,1)
  const basket=fruitBasket()
  seller.root.add(basket)
  const fruit=new T.Group()
  orange(fruit,0,0,0)
  const gift=bake(fruit,'Orange')
  scene.add(gift)
  vendor.root.position.set(-1.45,0,-1.9)
  seller.root.position.set(.492,0,0)
  seller.root.scale.setScalar(1.035)
  const toLocal=(g:T.Group,p:T.Vector3)=>g.worldToLocal(p.clone())
  const palm=(h:T.Mesh)=>h.getWorldPosition(new V())
  function pose(t:number){
    const approach=ease(t,0,2.75),leave=ease(t,9,11.95)
    const stride=wave(t,0,2.75)+wave(t,9,11.95)
    const phase=(approach*2.5+leave*1.5)*TAU
    const step=Math.sin(phase)*stride
    const nod=wave(t,2.8,3.65),thanks=wave(t,7.85,8.85)
    const offer=ease(t,3.7,5.75),take=ease(t,4.6,6.1),release=ease(t,6.4,7.9)
    const breath=Math.sin(t*2.17)
    shopper.root.position.set(-2.29+1.798*approach-1.55*leave,0,-.12*(1-approach)+.52*leave)
    shopper.root.rotation.y=1.49-.46*ease(t,1.5,2.8)-2.03*ease(t,8.67,9.95)+.67*ease(t,11,12)
    shopper.walk(phase,stride)
    shopper.head.rotation.set(.23*nod+.26*thanks+.13*(take-release)+.022*breath,.22-.42*ease(t,8.5,10),-.031)
    seller.root.rotation.y=-.91-.11*offer+.19*release+.02*Math.sin(t)
    seller.head.rotation.set(.29*wave(t,3.15,4.06)+.2*wave(t,4.4,6.85)+.13*wave(t,8.33,9.14),-.23-.14*leave,-.04)
    vendor.root.rotation.y=.25*Math.sin(t*.74)
    vendor.head.rotation.set(.25*wave(t,0,4)+.25*wave(t,8,11),.32*Math.cos(t*.92),.03)
    vendor.left.reach(new V(-.275,.96+.12*Math.sin(t*1.8),.395))
    vendor.right.reach(new V(.23,1.06+.07*Math.cos(t*2),.41))
    const greet=wave(t,2.3,4.08)
    shopper.right.reach(new V(.36-.29*greet,.79+.5*greet,.13+step*.135+.15*greet))
    const hold=new V(-.335,.878+.013*breath,.328)
    seller.left.reach(hold)
    basket.position.copy(hold).y+=.027
    const pass=new V(.004,1.246,.35)
    const sellerTarget=new V(.16,1.19+.015*breath,.429)
      .lerp(toLocal(seller.root,pass.clone().add(new V(.064,.01,0))),offer)
      .lerp(new V(.348,.836,.206),release)
    seller.right.reach(sellerTarget)
    const customerTarget=new V(-.359,.8,.15-step*.122)
      .lerp(toLocal(shopper.root,pass.clone().add(new V(-.064,0,0))),take)
      .lerp(new V(-.146,1.137+.015*breath,.38),release)
    shopper.left.reach(customerTarget)
    // Both palms meet before the fruit changes hands. World-space
    // interpolation also keeps a backwards timeline scrub continuous.
    gift.position.copy(palm(seller.right.hand)).lerp(palm(shopper.left.hand),ease(t,5.9,6.56))
    gift.position.y+=.108
    gift.rotation.z=-.14*breath
  }
  pose(0)
  return {pose,shopper,seller,vendor,gift,basket}
}
