// Distances in metres. The capture altitude is measured from the engine bells.
export const missions = [
  { title:'Vuelo completo', sub:'Despegue y captura', craft:'Super Heavy', target:28 },
  { title:'Super Heavy', sub:'Captura del booster', craft:'Super Heavy', target:28 },
  { title:'Starship', sub:'Captura de la nave', craft:'Starship', target:88 }
]
export const limits = { offset:5, speed:8, lateral:4 }
export function createFlight(mode=0) {
  return {
    mode, phase:'ready', time:0, elapsed:0, fuel:100, power:0, tilt:0,
    altitude:mode ? (mode===1 ? 318 : 378) : 20, x:mode ? (mode===1 ? 19 : -22) : 0,
    vx:0, vy:0, target:missions[mode].target, score:0, reason:'',
    separated:false, sepTime:0, sepX:0, sepVX:0, sepAltitude:0, sepVY:0
  }
}
export function start(f) {
  if (f.phase!=='ready') return
  f.phase='countdown'
  f.time=-3
}
export function active(f) {
  return ['countdown','ascent','return'].includes(f.phase)
}
export function guidance(f) {
  const h=f.altitude-f.target
  const targetSpeed=Math.min(43,Math.sqrt(Math.max(0,h)*18+14))
  if(f.vy < -targetSpeed) return 'Frena ahora'
  if(f.vy > -targetSpeed+5) return 'Suelta el motor'
  return 'Mantén el descenso'
}
export function step(f,input,dt) {
  if(!active(f)) return
  f.time+=dt
  if(f.phase==='countdown') {
    if(f.time<0) return
    f.phase=f.mode ? 'return':'ascent'
    if(f.mode) f.vy=-16
  }
  const up=f.phase==='ascent'
  f.elapsed+=dt
  const turn=Number(input.right)-Number(input.left)
  const wind=up ? .76 : (f.mode===2 ? -1.5 : 1.18)*Math.sin(.55*f.elapsed+.96)
  f.vx+=(turn*(up?5:8)+wind-f.vx*.98)*dt
  f.x+=f.vx*dt
  f.tilt+=((turn*(up?.069:.14)+f.vx*.007)-f.tilt)*dt*3
  f.power=f.fuel>0 ? (up ? (input.burn ? 1 : .8) : Number(input.burn)) : 0
  f.fuel=Math.max(0,f.fuel-dt*f.power*(up?4.5:5))
  const gravity=up ? 9.81 : 8.8
  const drag=up ? .00024 : .0038
  f.vy+=(f.power*(up?24:22)-gravity-f.vy*Math.abs(f.vy)*drag)*dt
  f.altitude+=f.vy*dt
  if(up && f.altitude>=500) {
    Object.assign(f,{phase:'return',separated:true,sepTime:f.time,sepX:f.x,sepVX:f.vx,
      sepAltitude:f.altitude+71,sepVY:f.vy,elapsed:0,power:0})
  }
  if(Math.abs(f.x)>90 || f.altitude>1100) {
    f.phase='lost'
    f.reason='Saliste del corredor de vuelo.'
  } else if(!up && f.altitude<=f.target) {
    f.altitude=f.target
    if(Math.abs(f.x)>limits.offset) f.reason='La etapa quedó fuera de los brazos.'
    else if(-f.vy>limits.speed) f.reason='La velocidad de descenso fue demasiado alta.'
    else if(Math.abs(f.vx)>limits.lateral) f.reason='Demasiada velocidad lateral en la captura.'
    if(f.reason) f.phase='lost'
    else {
      f.phase='won'
      f.score=Math.round(1000-40*Math.abs(f.x)-35*Math.abs(f.vy)-30*Math.abs(f.vx))
    }
  }
  if(!active(f)) f.power=0
}
