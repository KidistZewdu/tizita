import * as T from 'three'
import { SoftwareView } from './cpu.ts'
import { bake, block, part, tube } from './shapes.ts'
import { clothing } from './textiles.ts'

const maxZoom=4
const startYaw=-.21
const fit=(aspect:number)=>Math.max(1.095,.554/Math.max(.01,aspect))

// The stand and brass arch stay in the gallery as the garment turns on its
// spindle. The transparent studio version remains available for film renders.
function gallery(){
  const g=new T.Group()
  tube(g,0x10252a,0,-.18,0,.526,.61,.26,72)
  tube(g,0xb0733d,0,-.061,0,.529,.534,.013,72)
  tube(g,0x173739,0,-.106,0,.542,.55,.031,72)
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24
    const tile=block(g,i%2?0xbf864b:0x477671,.55*Math.sin(a),-.106,.55*Math.cos(a),.022,.022,.005)
    tile.rotation.order='YXZ';tile.rotation.y=a;tile.rotation.z=Math.PI/4
  }
  for(const [r,d,c] of [[.59,.007,0xc69658],[.625,.004,0x936840]]){
    part(g,new T.TorusGeometry(r,d,8,72,Math.PI),c,0,1.05,-.64)
    for(const sign of [-1,1]){
      tube(g,c,r*sign,.35,-.64,d,d,1.4,8)
      for(const y of [.13,.87,1.05])tube(g,0xf7b96c,r*sign,y,-.64,.017,.017,.012,8)
    }
  }
  for(const sign of [-1,1]){
    for(let i=0;i<11;i++){
      const x=sign*(.77+i*.102)
      const h=2.9-.48*Math.cos(i*.55)
      tube(g,i%2?0x1a4045:0x16343c,x,.72,-1.05+.11*Math.sin(i*.8),.051,.051,h,8)
      tube(g,0xb38451,x,.72+h/2,-1.05+.11*Math.sin(i*.8),.048,.051,.009,8)
    }
  }
  return bake(g,'Brass arch and inlaid plinth')
}

export function exhibitScene(display=false){
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-.65,.65,1,-1,.1,20)
  camera.position.set(0,1.36,7)
  camera.lookAt(0,.79,0)
  const sun=new T.DirectionalLight(0xfff3db,1.78)
  sun.position.set(-3,5,5)
  if(display){
    sun.castShadow=true
    Object.assign(sun.shadow.camera,{left:-1.5,right:1.5,top:2,bottom:-1,near:.1,far:16})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.set(1024,1024)
    sun.shadow.normalBias=.0015
    sun.shadow.bias=-.0001
    scene.add(gallery())
  }
  scene.add(sun,new T.HemisphereLight(0xfffcf3,0xe7d1b9,1.93))
  const support=new T.Group()
  tube(support,0x985c39,0,-.021,0,.419,.442,.054,64)
  tube(support,0xe8b957,0,.012,0,.419,.425,.021,64)
  tube(support,0x295751,0,.035,0,.407,.415,.028,64)
  tube(support,0x886336,0,.704,0,.018,.018,1.35,10)
  tube(support,0x845134,0,1.455,0,.077,.123,.244,24)
  tube(support,0xd39947,0,1.585,0,.082,.082,.028,24)
  scene.add(bake(support,'Dress form'))
  const forms=[0,1,2].map(i=>bake(clothing(i),'Textile '+i))
  scene.add(...forms)
  function pose(index:number,angle:number,aspect:number,scale=1,x=0,y=0) {
    const half=(display?fit(aspect):Math.max(.938,.554/Math.max(.01,aspect)))/scale
    if(display)y-=.07/scale
    camera.top=y+half;camera.bottom=y-half
    camera.right=x+half*aspect;camera.left=x-half*aspect
    camera.updateProjectionMatrix()
    forms.forEach((f,i)=>{ f.visible=index===i;f.rotation.y=angle })
  }
  function dispose(){
    scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}})
    sun.shadow.dispose()
  }
  return {scene,camera,pose,dispose}
}

export function createExhibit(canvas:HTMLCanvasElement,index:number,onZoom?:(scale:number)=>void){
  const exhibit=exhibitScene(true)
  const context=typeof WebGL2RenderingContext==='undefined'?null:
    canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  const gpu=context?new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}):null
  const view=gpu?null:new SoftwareView(canvas)
  if(gpu){
    gpu.shadowMap.enabled=true
    gpu.shadowMap.type=T.PCFShadowMap
    gpu.setClearColor(0,0)
  }
  let look=index,yaw=startYaw,frame=0,width=0,height=0
  let scale=1,reported=1,x=0,y=0
  let reveal=gpu&&window.matchMedia('(prefers-reduced-motion: no-preference)').matches?performance.now():null
  // Keep the outer hem, shoulders and stand within reach without letting the
  // whole display slide away. These bounds are in the camera's image plane.
  function constrain(){
    if(!width||!height)return
    const aspect=width/height,half=fit(aspect)/scale
    const maxX=Math.max(0,.554-half*aspect),maxY=Math.max(0,.9-half)
    x=T.MathUtils.clamp(x,-maxX,maxX)
    y=T.MathUtils.clamp(y,-maxY,maxY)
  }
  function draw(now:number){
    frame=0
    if(!width||!height)return
    if(reveal!==null){
      const u=T.MathUtils.clamp((now-reveal)/2400,0,1)
      yaw=startYaw-.76*(1-u)**3
      if(u<1)dirty()
      else reveal=null
    }
    exhibit.pose(look,yaw,width/height,scale,x,y)
    if(gpu)gpu.render(exhibit.scene,exhibit.camera)
    else view!.render(exhibit.scene,exhibit.camera,3.5)
    if(reported!==scale){reported=scale;onZoom?.(scale)}
  }
  function dirty(){if(!frame)frame=requestAnimationFrame(draw)}
  const observer=new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;height=entry.contentRect.height
    if(!width||!height)return
    constrain()
    if(gpu){
      gpu.setPixelRatio(Math.min(window.devicePixelRatio||1,2,Math.sqrt(2_400_000/(width*height))))
      gpu.setSize(width,height,false)
    }else view!.resize(width,height,window.devicePixelRatio||1)
    dirty()
  })
  observer.observe(canvas)
  function rotate(delta:number){reveal=null;yaw+=delta;dirty()}
  function reset(){reveal=null;scale=1;x=y=0;yaw=startYaw;dirty()}
  // Preserve the point under the wheel or pinch midpoint as the frustum
  // changes. dx/dy describe movement of that point in CSS pixels.
  function zoom(factor:number,dx=0,dy=0,anchorX=0,anchorY=0){
    if(!width||!height)return
    reveal=null
    const before=scale
    scale=T.MathUtils.clamp(scale*factor,1,maxZoom)
    if(before===scale&&!dx&&!dy)return
    const unit=2*fit(width/height)/height
    x+=unit*(anchorX/before-(anchorX+dx)/scale)
    y-=unit*(anchorY/before-(anchorY+dy)/scale)
    constrain()
    dirty()
  }
  const pointers=new Map<number,{x:number,y:number}>()
  let tap:{x:number,y:number}|null=null
  function down(e:PointerEvent){
    if(e.button>0||pointers.size>=2)return
    reveal=null
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    tap=pointers.size===1?{x:e.clientX,y:e.clientY}:null
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e:PointerEvent){
    const prev=pointers.get(e.pointerId)
    if(!prev)return
    if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<5)return
    tap=null
    const dx=e.clientX-prev.x,dy=e.clientY-prev.y
    if(pointers.size===2){
      const [a,b]=pointers.values(),other=prev===a?b:a
      const distance=(x:number,y:number)=>Math.max(8,Math.hypot(x-other.x,y-other.y))
      const rect=canvas.getBoundingClientRect()
      zoom(distance(e.clientX,e.clientY)/distance(prev.x,prev.y),dx/2,dy/2,
        (prev.x+other.x-width)/2-rect.left,(prev.y+other.y-height)/2-rect.top)
    }else{
      if(!e.shiftKey&&dx)rotate(dx*Math.PI*1.75/Math.max(100,width))
      if(scale>1)zoom(1,e.shiftKey?dx:0,dy)
    }
    prev.x=e.clientX;prev.y=e.clientY
  }
  function cancel(e:PointerEvent){if(pointers.delete(e.pointerId))tap=null}
  function up(e:PointerEvent){
    if(!pointers.has(e.pointerId))return
    if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<5){
      const rect=canvas.getBoundingClientRect()
      zoom(scale===maxZoom?1/scale:2,0,0,tap.x-rect.left-width/2,tap.y-rect.top-height/2)
    }
    cancel(e)
  }
  function wheel(e:WheelEvent){
    e.preventDefault()
    const rect=canvas.getBoundingClientRect()
    const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1)
    zoom(Math.exp(-pixels*(e.ctrlKey?.01:.0025)),0,0,
      e.clientX-rect.left-width/2,e.clientY-rect.top-height/2)
  }
  function keys(e:KeyboardEvent){
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      const side=e.key==='ArrowLeft'?-1:1
      if(e.shiftKey)zoom(1,-side*width*.18)
      else rotate(side*.32)
    }
    else if(e.key==='ArrowUp'||e.key==='ArrowDown')zoom(1,0,height*(e.key==='ArrowUp'?.18:-.18))
    else if(e.key==='+'||e.key==='=')zoom(1.4)
    else if(e.key==='-')zoom(1/1.4)
    else if(e.key==='Home'||e.key==='0')reset()
    else return
    e.preventDefault()
  }
  canvas.addEventListener('pointerdown',down)
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('pointerup',up)
  canvas.addEventListener('pointercancel',cancel)
  canvas.addEventListener('lostpointercapture',cancel)
  canvas.addEventListener('wheel',wheel,{passive:false})
  canvas.addEventListener('keydown',keys)
  return {
    select(i:number){if(look!==i){look=i;reset()}},
    rotate,reset,zoom,maxZoom,
    dispose(){
      observer.disconnect()
      cancelAnimationFrame(frame)
      canvas.removeEventListener('pointerdown',down)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('pointerup',up)
      canvas.removeEventListener('pointercancel',cancel)
      canvas.removeEventListener('lostpointercapture',cancel)
      canvas.removeEventListener('wheel',wheel)
      canvas.removeEventListener('keydown',keys)
      pointers.clear()
      gpu?.dispose()
      view?.dispose()
      exhibit.dispose()
    }
  }
}
