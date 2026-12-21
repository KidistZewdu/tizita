import * as T from 'three'
import { block, group, part, stone, tube, TAU } from './shapes.ts'

type Point=[number,number,number]
type Pattern=[number,number,number,number]
const ivory=0xfffaea,white=0xfffdf4,shadow=0xe6dbc3
const coffee=0x422531,red=0xb11e31,gold=0xe9a325,green=0x176954,blue=0x24578f
const palettes:Pattern[]=[
  [green,red,gold,coffee], [0x224b62,0xcc5b32,0xeab03e,0x14383c], [red,0x921a29,0xe9ab41,coffee]
]

// Each strip is a real curved surface. Even the small woven diamonds turn
// with the pleats. No photograph or image texture is needed by either renderer.
export function clothing(look:number,detail=true,articulated=false){
  const root=new T.Group(), faces=new Map<number,number[]>()
  const [base,accent,trim,dark]=palettes[look]
  const man=look===2, N=detail?80:10
  function face(c:number,a:Point,b:Point,d:Point,e?:Point){
    if(!faces.has(c))faces.set(c,[])
    const verts=faces.get(c)!
    verts.push(...a,...b,...d)
    if(e)verts.push(...a,...d,...e)
  }
  type Surface=(u:number,v:number)=>Point
  function strip(surface:Surface,n:number,lo:number,hi:number,color:number) {
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n
      face(color,surface(a,lo),surface(b,lo),surface(b,hi),surface(a,hi))
    }
  }
  // Alternating stepped lozenges with contrasting central stitches.
  function weave(surface:Surface,n:number,lo:number,hi:number){
    const rows=detail?[0,.06,.14,.19,.27,.73,.81,.86,.94,1]:[0,.22,.78,1]
    const colors=detail?[dark,trim,white,accent,base,accent,white,trim,dark]:[base,accent,trim]
    const band=(u:number,v:number)=>surface(u,lo+(hi-lo)*v)
    for(let k=0;k<rows.length-1;k++){
      if(k!==4||!detail){strip(band,n,rows[k],rows[k+1],colors[k]);continue}
      for(let j=0;j<n;j++){
        const a=j/n,b=(j+1)/n,m=(a+b)/2
        const color=j%2?accent:base
        const diamond=[band(a,.5),band(m,.27),band(b,.5),band(m,.73)]
        face(color,diamond[0],band(a,.27),diamond[1])
        face(color,diamond[1],band(b,.27),diamond[2])
        face(color,diamond[2],band(b,.73),diamond[3])
        face(color,diamond[3],band(a,.73),diamond[0])
        const core=[band(a+.32/n,.5),band(m,.404),band(b-.32/n,.5),band(m,.596)]
        for(let p=0;p<4;p++){
          const q=(p+1)%4
          face(j%2?white:trim,diamond[p],diamond[q],core[q],core[p])
        }
        face(dark,core[0],core[1],core[2],core[3])
      }
    }
  }
  function transfer(a:Point,b:Point,t:number):Point {
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
  }
  const L=detail?20:7
  if(!man){
    const skirt:Surface=(u,y)=>{
      const a=u*TAU, t=(y-.1)/.965
      const pleat=detail?(.013*Math.cos(20*a)+.009*Math.sin(10*a+.2))*Math.sin(.5+1.95*t):0
      const r=.429-.266*t+.038*Math.sin(2.7*t)+pleat
      return [Math.sin(a)*r,y+.008*(1-t)*Math.sin(a*5),Math.cos(a)*r*.84]
    }
    const hem=look===0?.285:.245
    strip(skirt,N,.1,.127,ivory)
    weave(skirt,detail?40:N,.127,hem)
    strip(skirt,N,hem,.84,white)
    strip(skirt,N,.84,1.012,ivory)
  }else{
    for(const sign of [-1,1]){
      const leg:Surface=(u,t)=>{
        const a=u*TAU,r=.057+.05*t+.022*Math.sin(t*4)
        return [sign*(.11-.019*t)+r*Math.sin(a),.08+.89*t,r*Math.cos(a)]
      }
      strip(leg,L,0,.04,shadow)
      strip(leg,L,.04,.26,ivory)
      strip(leg,L,.26,1,white)
    }
  }

  const neck=(a:number)=>1.474-.128*Math.max(0,1-2.7*Math.abs(Math.atan2(Math.sin(a),Math.cos(a))))
  const torso:Surface=(u,t)=>{
    const a=u*TAU, w=man?.214:.168
    const width=w+.05*t-.032*Math.sin(2*Math.PI*t)-.02*Math.pow(t,8)
    return [Math.sin(a)*width, (man?.701:1.033)+(neck(a)-(man?.701:1.033))*t,
      Math.cos(a)*(.122+.052*Math.sin(t*Math.PI)-.015*t)]
  }
  strip(torso,N,0,.44,ivory)
  strip(torso,N,.44,.75,white)
  strip(torso,N,.75,1,white)
  if(!articulated)for(const side of [-1,1]){
    const arm:Surface=(u,t)=>{
      const a=u*TAU,r=.055+.028*t+.009*Math.sin(t*Math.PI)
      return [side*((man?.366:.35)-.135*t)+Math.sin(a)*r,.84+.575*t,
        Math.cos(a)*r+.063*(1-t)]
    }
    if(man)strip(arm,L,0,.14,ivory)
    else weave(arm,detail?10:L,0,.15)
    strip(arm,L,man?.14:.15,.6,white)
    strip(arm,L,.6,1,ivory)
    stone(root,ivory,side*(man?.225:.207),1.396,0,.09,.078,.094,detail)
  }
  if(!man){
    const sash:Surface=(u,v)=>[(.215-.045*v)*Math.sin(u*TAU),1.005+v*.082,(.184-.04*v)*Math.cos(u*TAU)]
    strip(sash,N,0,.16,trim)
    strip(sash,N,.16,.84,look===0?blue:accent)
    strip(sash,N,.84,1,trim)
    const panel:Surface=(u,v)=>{
      const x=(u-.5)*.095
      return [x,1.083+.257*v,.163+.022*Math.sin((v+.1)*Math.PI)-x*x*2]
    }
    if(detail)weave((a,b)=>panel(b,a),6,0,1)
    else strip(panel,1,0,1,base)
    for(const sign of [-1,1]){
      const collar:Surface=(u,v)=>{
        const a=sign*.595*u/TAU
        const [x,y,z]=transfer(torso(a,.75),torso(a,1),.57+v*.43)
        return [x,y,z+.006]
      }
      weave(collar,detail?7:1,0,1)
    }
    if(detail){
      const tail:Surface=(u,v)=>[.264-.141*v+(u-.5)*.071,.455+.599*v,.265-.141*v+.026*Math.sin(v*Math.PI)-.022*(u-.5)]
      weave(tail,3,0,.2)
      strip(tail,3,.2,.6,look===0?blue:accent);strip(tail,3,.6,1,look===0?blue:accent)
      for(let k=0;k<9;k++){
        const [x,y,z]=tail(k/9,0)
        tube(root,k%2?trim:ivory,x,y-.024,z,.003,.004,.05,4)
      }
    }
  }
  if(look!==0){
    // The netela sits lightly across the shoulders. The heavier gabi covers
    // the arms with a longer, sloped lower edge and a folded upper edge.
    const wrap:Surface=(u,t)=>{
      const a=u*TAU, front=Math.max(0,Math.cos(a)), tilt=Math.sin(a)
      const bottom=man?.774+.171*tilt+.085*front:.989+.13*tilt+.17*front
      const top=1.535-(man?.128:.195)*front**3+.031*tilt
      const swell=Math.sin(t*Math.PI)
      const w=(man?.431:.402)-.118*t+.025*swell-.197*t**6
      const r=(man?.237:.21)+.028*swell-.084*t**5
      const ripple=detail?.012*Math.sin(a*13+2*t)*swell:0
      return [tilt*(w+ripple),bottom+(top-bottom)*t-.029*swell*Math.cos(a*3),Math.cos(a)*(r+ripple)]
    }
    strip(wrap,N,0,.025,shadow)
    if(man){
      strip(wrap,N,.025,.126,red)
      strip(wrap,N,.126,.149,ivory)
      strip(wrap,N,.149,.168,red)
    }else weave(wrap,detail?40:N,.025,.168)
    const cuts=detail?[.168,.33,.515,.562,.605,.782,.872,.94,1]:[.168,.78,1]
    for(let i=1;i<cuts.length;i++)strip(wrap,N,cuts[i-1],cuts[i],i===3||i===6?0xeae4d4:i%2?white:ivory)
    const start:Point=[.329,1.345,.153],end:Point=[.226,1.467,.154]
    const drop:Surface=(u,v)=>{
      const at=transfer(start,end,u)
      return [at[0]+(1-v)*(.14-.06*u)+.023*Math.sin(v*6),at[1]-(1-v)*(man?.92:.781),at[2]+.041*Math.sin(v*3.3)-.019*Math.cos(u*8)]
    }
    strip(drop,L,0,.031,white)
    if(man)strip(drop,L,.031,.118,red)
    else weave(drop,detail?5:2,.031,.143)
    strip(drop,L,man?.118:.143,.61,ivory)
    strip(drop,L,.61,1,white)
    if(detail)for(let i=0;i<14;i++){
      const [x,y,z]=drop(i/14,0)
      tube(root,ivory,x,y-.022,z,.003,.002,.048+.01*Math.sin(i),4)
    }
  }
  for(const [tint,points] of faces){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geometry.computeVertexNormals()
    part(root,geometry,tint,0,0,0)
  }
  return root
}

// At street scale retain the silhouette, border placement and palette with
// fewer folds, sharing each variation's geometry among all shoppers.
const samples=new Map<number,T.Group>()
export function dressFigure(parent:T.Group,look:number,size:number,skin:number,style:number){
  const g=group(parent,0,0,0)
  g.scale.setScalar(size/1.78)
  if(!samples.has(look))samples.set(look,clothing(look,false))
  g.add(samples.get(look)!.clone())
  for(const s of [-1,1]){
    block(g,0x492d28,s*.109,.046,.023,.102,.093,.197)
    stone(g,skin,s*(look===2?.371:.353),.797,.07,.048,.087,.048)
  }
  tube(g,skin,0,1.476,0,.09,.106,.185,7)
  stone(g,skin,0,1.613,.028,.146,.176,.147)
  if(look===1){
    stone(g,white,0,1.693,-.03,.176,.143,.172)
    stone(g,ivory,0,1.569,-.097,.15,.171,.111)
  }else{
    stone(g,0x302129,0,1.715,-.021,.17,.114,.171)
    if(look===0)stone(g,0x2d2026,.01,1.686,-.139,.139,.14,.139)
  }
  if(style%4===0){
    tube(g,0xbb6c31,0,1.882,0,.257,.163,.145,9)
    tube(g,0xe8a445,0,1.972,0,.221,.26,.049,9)
  }
  return g
}
