import * as T from 'three'
import { bake, block, group, part, rng, rod, stone, tube, TAU } from './shapes.ts'

type Point = [number,number,number]
type Course = [number,number,number] // height, radius, colour to the next course
const cream=0xffedc4, ochre=0xe5a13f, clay=0xc2492d, teal=0x1d6563
const timber=0x804027, bark=0x573422, straw=0xd89441

// Assemble the awning, woven details and distant landscape by material.
function facets(parent:T.Group) {
  const colours=new Map<number,number[]>()
  function face(c:number,...points:Point[]) {
    if(!colours.has(c))colours.set(c,[])
    const list=colours.get(c)!
    for(let i=1;i<points.length-1;i++)list.push(...points[0],...points[i],...points[i+1])
  }
  function finish(){
    for(const [c,vertices] of colours){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
      part(parent,geo,c,0,0,0)
    }
  }
  return {face,finish}
}
type Face=ReturnType<typeof facets>['face']

// Rows of coiled straw or painted clay. The inner wall can taper back down
// after the rim, so the jars have a real opening from every angle.
function vessel(face:Face,x:number,y:number,z:number,s:number,rows:Course[],n=12) {
  function point([h,r]:Course,i:number):Point{
    return [x+s*r*Math.sin(TAU*i/n),y+s*h,z+s*r*Math.cos(TAU*i/n)]
  }
  for(let k=1;k<rows.length;k++){
    const a=rows[k-1],b=rows[k]
    for(let j=0;j<n;j++){
      const p=point(a,j),q=point(a,j+1),r=point(b,j+1)
      if(b[1]===0)face(a[2],p,q,r)
      else face(a[2],p,q,r,point(b,j))
    }
  }
}

function stall(g:T.Group,face:Face){
  for(const x of [-2.66,.86]){
    for(const z of [-1.22,-2.38]){
      tube(g,timber,x,1.18,z,.046,.057,2.36)
      for(const y of [.92,2.12,2.17])tube(g,straw,x,y,z,.061,.061,.038)
      rod(g,bark,[x,1.92,z],[x+(x<0?.34:-.34),2.34,z],.04)
    }
    block(g,bark,x,2.3,-1.8,.09,.085,1.72)
  }
  for(const z of [-.96,-2.65])block(g,timber,-.9,2.32,z,3.83,.095,.086)
  const front=-.89
  for(let i=0;i<13;i++){
    const x=-2.85+.3*i,c=i%2?cream:clay
    function edge(u:number,y:number,z=front):Point{return [x+.3*u,y,z]}
    const canvas=(u:number,y:number,z:number)=>edge(u,y+.039*Math.sin(Math.PI*u),z)
    for(let j=0;j<6;j++){
      const u=j/6,v=(j+1)/6
      face(c,canvas(u,2.36,front),canvas(v,2.36,front),canvas(v,2.76,-1.94),canvas(u,2.76,-1.94))
      face(c,canvas(u,2.76,-1.94),canvas(v,2.76,-1.94),canvas(v,2.36,-2.74),canvas(u,2.36,-2.74))
      const hem=(t:number)=>2.21-.088*Math.sin(Math.PI*t)
      const flap=(t:number,dy=0)=>edge(t,hem(t)+dy,front+.052*Math.sin(Math.PI*t))
      face(c,canvas(u,2.36,front),canvas(v,2.36,front),flap(v,.017),flap(u,.017))
      face(ochre,flap(u,.017),flap(v,.017),flap(v),flap(u))
    }
    if(i%2===1){
      rod(g,straw,edge(.5,2.13,front+.052),edge(.5,2.06,front+.052),.008)
      tube(g,ochre,x+.15,2.04,front+.052,.012,.032,.058,6)
    }
  }

  // Deep shade at the back frames the vendor without obscuring the view.
  block(g,0x185051,-.9,1.16,-2.49,3.51,2.32,.05)
  for(let i=0;i<11;i++)block(g,0x24605b,-2.55+i*.326,1.18,-2.46,.132,2.27,.025)
  for(const [x,c,d] of [[-2.26,0xa32b25,ochre],[-.72,0x184158,cream],[.42,0xc9692b,teal]]){
    block(g,c,x,1.7,-2.39,.51,1.2,.043)
    for(const [y,h] of [[1.15,.021],[1.19,.012],[1.26,.078],[1.33,.014],[1.37,.023],[2.12,.016]])
      block(g,d,x,y,-2.364,.51,h,.016)
    for(let j=0;j<10;j++)block(g,j%2?d:c,x-.23+j*.051,1.075,-2.39,.023,.08,.021)
    for(let j=-2;j<=2;j++)block(g,c,x+j*.101,1.26,-2.35,.051,.051,.012).rotation.z=Math.PI/4
  }
  // Shallow woven trays hang face out on the rear crossbar.
  for(const [x,y,s,c] of [[-.09,1.647,.298,clay],[-.56,1.745,.163,teal]]){
    const disk=group(g,x,y,-2.274)
    disk.rotation.x=Math.PI/2-.12
    for(const [i,col] of [bark,straw,cream,c,ochre,c,cream,teal].entries()){
      const r=(1-i*.123)*s
      tube(disk,col,0,i*.008,0,r,r,.011,18)
    }
    for(let i=0;i<16;i++){
      const a=i*TAU/16
      block(disk,c,.788*s*Math.sin(a),.022,.788*s*Math.cos(a),.113*s,.012,.165*s).rotation.y=a+.3
    }
  }
  // Slatted counter, with a clear bay for hands in front of the vendor.
  for(let i=0;i<16;i++)block(g,[0x945333,0xae663b,0x915031][i%3],-2.55+.22*i,.365,-1.4,.213,.73,.44)
  block(g,bark,-.9,.685,-1.178,3.51,.092,.06)
  block(g,0xbc743d,-.9,.76,-1.38,3.52,.08,.46)
  block(g,ochre,-.9,.75,-1.147,3.53,.018,.009)
  for(const [x,c] of [[-1.47,0xb94431],[.22,teal]]){
    block(g,c,x,.435,-1.12,.631,.7,.024)
    for(const y of [.131,.171,.285,.325])block(g,cream,x,y,-1.103,.632,.02,.012)
    for(let i=-3;i<=3;i++)block(g,ochre,x+i*.088,.224,-1.099,.058,.058,.012).rotation.z=Math.PI/4
    for(let i=-6;i<=6;i++)block(g,cream,x+i*.049,.069,-1.12,.024,.069,.019)
  }
  const rand=rng(982)
  const fruit=[0xc83320,0xf19714,0x85ac38,0x809832]
  for(const [i,x] of [-2.288,-.933,-.33,.287].entries()){
    const z=-1.38
    vessel(face,x,.8,z,1,[[0,.152,timber],[.081,.228,ochre],[.104,.246,teal],[.122,.25,straw],[.149,.264,cream],[.16,.264,bark],[.16,0,0]])
    for(let j=0;j<16;j++){
      const a=TAU*j/10,r=j<10?.183:j<15?.11:0
      const u=x+r*Math.sin(a),v=z+r*Math.cos(a),y=.974+(j<10?0:j<15?.093:.17)+.022*rand()
      stone(g,fruit[i],u,y,v,.074,.074,.077).rotation.y=a
      if(j%3===0)stone(g,0x528432,u+.022,y+.066,v,.052,.015,.025).rotation.z=.49
    }
  }
  for(let j=0;j<4;j++){
    const cloth=group(g,-1.746,.84+j*.078,-1.34,(j%2-.5)*.13)
    block(cloth,[teal,ochre,clay,cream][j],0,0,0,.47,.074,.344)
    for(const u of [.097,.125,.152])block(cloth,j===3?teal:cream,u,0,.003,.012,.078,.351)
  }
}

function shore(face:Face,g:T.Group){
  const r=rng(646)
  face(0x44a6ac,[-40,-.22,-2],[40,-.22,-2],[40,-.22,-15],[-40,-.22,-15])
  for(let i=0;i<156;i++){
    const x=r()*9-4,z=-3-r()*8.7,y=-.215,l=.05+r()*.38
    face([0x3499a2,0x82c9c5,0xb7dcd3,0x62bdba][i%4],[x-l,y,z],[x,y,z+.047],[x+l,y,z],[x,y,z-.059])
  }
  for(const [k,c] of [0x97c2c0,0x6babae,0x528e8a].entries()){
    const z=-11.9+.42*k
    const line=(x:number):Point=>[x,.16+.205*Math.sin(2*x+k*2)+.27*Math.sin(.85*x-1.7*k)-.09*k+.088*r(),z+.13*r()]
    let p=line(-22)
    for(let i=1;i<=110;i++){
      const q=line(-22+.4*i)
      const near=(v:Point):Point=>[v[0],-.26,v[2]+.54+.21*k]
      const far=(v:Point):Point=>[v[0],-.26,v[2]-.44]
      face(c,near(p),near(q),q,p)
      face(c,far(p),far(q),q,p)
      p=q
    }
  }
  // A small sailing boat beyond the reeds, with a warm broken reflection.
  const boat=group(g,1.65,-.22,-8.19,-.24)
  tube(boat,0x6c4830,0,.064,0,.374,.22,.152,8).scale.z=.32
  tube(boat,ochre,0,.14,0,.38,.372,.029,8).scale.z=.32
  rod(boat,bark,[.035,.14,0],[.035,.88,0],.011)
  const sail=facets(boat)
  // Each panel billows away from the mast, catching light as the camera turns.
  for(const sign of [-1,1]){
    const corner:Point=sign<0?[.006,.806,0]:[.065,.697,0]
    const foot=(u:number):Point=>[corner[0]+u*(sign<0?-.307:.215),.19-.017*Math.sin(Math.PI*u),.096*Math.sin(Math.PI*u)]
    for(let i=0;i<8;i++)sail.face(sign<0?cream:0xffdda0,corner,foot(i/8),foot((i+1)/8))
  }
  sail.face(clay,[.025,.88,0],[-.123,.854,0],[.025,.83,0])
  sail.finish()
  for(let i=0;i<5;i++)block(boat,i%2?0xf6db9c:0x4f898e,r()*.14-.1,.007,.18+i*.16,.53-i*.086,.006,.075)
  for(let i=0;i<22;i++){
    const x=-5+i*.48,z=-2.38+r()*.25
    stone(g,i%2?0xcf8e4c:0xa87540,x,-.11,z,.45,.123,.32)
    if(x>.97&&x<1.8)continue
    for(let j=0;j<5;j++){
      const h=.14+.27*r()
      face(j%2?0x8b9d3d:0x4d7c4a,[x-.065,0,z],[x+.065,0,z],[x+r()*.5-.25,h,z+.082*r()])
    }
  }
  // A bent trunk and arching pairs of leaflets frame the open side.
  const p=group(g,2.55,0,-1.49)
  for(let i=0;i<13;i++){
    const x=(j:number)=>-.00185*j*j
    rod(p,i%2?0x845038:0x99633a,[x(i),.161*i,0],[x(i+1),.161*(i+1)+.04,0],.139-.0045*i)
  }
  for(let i=0;i<11;i++){
    const f=group(p,-.312,2.11,0,i*2.39)
    const l=1.08+.32*r(),rise=.28+.15*(i%4)
    const spine=(t:number):Point=>[l*t,rise*t*(2-t)-.74*t*t,0]
    const leaf=facets(f)
    for(let j=0;j<10;j++){
      const t=j/10,w=.23*Math.sin(.21+2.87*t)
      const a=spine(t),b=spine(t+.1)
      for(const s of [-1,1]){
        const c=[0x558445,0x7da13a,0x336b49,0x659b4c][(i+(s>0?1:0))%4]
        leaf.face(c,a,b,[b[0]+w*.58,b[1]-w*.74,s*w],[a[0]+w*.88,a[1]-w*.62,s*w])
      }
    }
    leaf.finish()
  }
}

function garden(face:Face,g:T.Group){
  const r=rng(2371)
  for(const [x,z] of [[2.23,-1.41],[2.59,-1.18],[3.12,-1.34],[-3.16,-1.65],[-3.69,-1.22]]){
    for(let i=0;i<12;i++){
      const a=i*2.4,h=.27+r()*.49
      const dir=Math.sin(a),depth=Math.cos(a),l=.19+r()*.22
      const tip:Point=[x+dir*l,h,z+depth*l]
      const stem:Point=[x,-.02,z]
      const mid:Point=[x+dir*l*.53,h*.78,z+depth*l*.53]
      for(const sign of [-1,1]){
        const side:Point=[mid[0]+sign*.08*depth,mid[1]-.095,mid[2]-sign*.08*dir]
        const c=[0x306949,0x548836,0x769632,0x639350][(i+sign+1)%4]
        face(c,stem,mid,side)
        face(c,tip,side,mid)
      }
      if(i%3===0){
        stone(g,i%2?0xef5125:ochre,tip[0],h,tip[2],.042,.089,.052).rotation.z=-dir*.8
      }
    }
  }
  for(let i=0;i<135;i++){
    const x=r()*8-4,z=r()*6-2.2
    if(Math.abs(x)<2.1&&Math.abs(z)<1.02)continue
    const size=.013+r()*.065
    stone(g,[0xe7aa67,0xe3a761,0xffcd82][i%3],x,-.008,z,size,.007,size*.59).rotation.y=i
  }
}

function mat(face:Face) {
  // Flat inlaid courses keep shoes grounded without flickering at grazing angles.
  const oval=(a:number,r:number,y:number):Point=>[-.14+Math.sin(a)*1.87*r,y,Math.cos(a)*.92*r]
  const courses=[1,.969,.941,.92,.857,.836,.814,.774,0]
  for(let i=0;i<64;i++){
    const u=TAU*i/64,v=TAU*(i+1)/64
    for(const [j,c] of [0x9e542c,0xd48737,teal,i%2?cream:clay,teal,ochre,0xf4bf6c,0xe5a95a].entries()){
      const a=courses[j],b=courses[j+1]
      if(!b)face(c,oval(u,a,0),oval(v,a,0),oval(u,0,0))
      else face(c,oval(u,a,0),oval(v,a,0),oval(v,b,0),oval(u,b,0))
    }
  }
}

export function marketSet():T.Mesh {
  const g=new T.Group(),{face,finish}=facets(g)
  face(0xedbd7d,[-70,-.008,-2.43],[-70,-.008,75],[70,-.008,75],[70,-.008,-2.43])
  mat(face)
  shore(face,g)
  garden(face,g)
  stall(g,face)
  for(const [x,z,h] of [[1.39,-1.76,.69],[1.08,-1.41,.49],[1.61,-1.38,.352],[-2.94,-.92,.78]]){
    vessel(face,x,0,z,h,[[0,.192,0x9c4027],[.23,.326,0xb8592e],[.47,.345,0xd67845],[.52,.339,cream],
      [.545,.329,bark],[.576,.319,0xc56332],[.712,.247,0xad502b],[.79,.122,0xba592e],
      [.922,.117,0x9b4427],[.949,.152,0xe19047],[1,.149,0xea9051],[1,.102,bark],[.817,.094,0x402c26],[.81,0,0]])
  }
  finish()
  return bake(g,'Market stall on the shore of Lake Tana')
}
