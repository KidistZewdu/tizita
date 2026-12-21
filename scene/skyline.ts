import { MathUtils } from 'three'
import type { Pose } from './cinema.ts'

export const firstYear=2016
export const lastYear=2050
export const tickMs=410

// Follow the changing roofline while keeping the shore in the foreground.
// Both halves of the year comparison use the same final camera.
export function cityShot(aspect:number,year:number):Pose {
  const t=MathUtils.smootherstep(year,firstYear,lastYear-1)
  const portrait=MathUtils.clamp((1.25-aspect)*1.45,0,1)
  const pullback=1+portrait*(.57-.36*t)
  return {
    x:MathUtils.lerp(2.6,10.7,t)-portrait*1.65*(1-t),
    y:MathUtils.lerp(3.26,9.3,t),
    z:MathUtils.lerp(-1.65,-4.4,t),
    yaw:MathUtils.lerp(.075,.195,t)+.09*Math.sin(t*Math.PI),
    angle:MathUtils.lerp(.255,.128,t),
    distance:MathUtils.lerp(39,73,t)*pullback
  }
}

// Flight uses a short look vector. Preserve the exact eye when switching
// from an orbit, then move along camera-local horizontal and vertical axes.
export function pilotPose(p:Pose):Pose {
  const d=p.distance-1
  return {...p,distance:1,
    x:p.x+d*Math.sin(p.yaw)*Math.cos(p.angle),
    y:p.y+d*Math.sin(p.angle),
    z:p.z+d*Math.cos(p.yaw)*Math.cos(p.angle)}
}
export const controls=['w','s','a','d','q','e'] as const
export type Direction=typeof controls[number]

export function pilot(){
  const held=new Set<Direction>()
  let right=0,forward=0,lift=0
  function brake(){
    held.clear()
    right=forward=lift=0
  }
  function drive(p:Pose,dt:number){
    const speed=9.5
    const down=(k:Direction)=>Number(held.has(k))
    const dx=down('d')-down('a'),dz=down('w')-down('s'),dy=down('e')-down('q')
    const step=speed/Math.max(1,Math.hypot(dx,dy,dz))
    const acceleration=1-Math.exp(-dt*7)
    right+=(dx*step-right)*acceleration
    forward+=(dz*step-forward)*acceleration
    lift+=(dy*step-lift)*acceleration
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
    p.x=MathUtils.clamp(p.x+dt*(c*right-s*forward),-45,57)
    p.z=MathUtils.clamp(p.z-dt*(s*right+c*forward),-47,82)
    p.y=MathUtils.clamp(p.y+dt*lift,2.25,49)
    return held.size>0||Math.hypot(right,forward,lift)>.012
  }
  return {drive,brake,held}
}
