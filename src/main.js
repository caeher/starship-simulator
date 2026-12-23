import './style.css'
import {setup} from './world.js'
import {icon} from './icons.js'
import {createFlight,active,step,start,missions,guidance,limits} from './flight.js'

const $=id=>document.getElementById(id)
const views=['Orbital','Lateral','Aérea','Detalle']
const input={left:false,right:false,burn:false}
const dialog=$('dialog')
let f=createFlight(), world, view=0, muted=false, audio, gain, last=0, carry=0
let popup='',endDelay=0
document.querySelectorAll('[data-i]').forEach(el=>{
  el.innerHTML=icon(el.dataset.i)
  if(el.title) el.setAttribute('aria-label',el.title)
})
const choices=missions.map((m,i)=>{
  const el=document.createElement('button')
  el.innerHTML=icon(['rocket','booster','ship'][i])+'<span>'+m.title+'<span>'+m.sub+'</span></span>'
  el.onclick=()=>select(i)
  $('choices').append(el)
  return el
})
function select(mode){
  f=createFlight(mode)
  endDelay=0
  choices.forEach((el,i)=>el.setAttribute('aria-pressed',i===mode))
  clearInput()
  view=-1
  camera()
  renderUI()
}
function camera(){
  view=(view+1)%views.length
  $('camera').querySelector('span').textContent=views[view]
  world?.reset()
}
function enableAudio(){
  if(!window.AudioContext || muted) return
  if(audio){audio.resume();return}
  audio=new AudioContext()
  const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
  const samples=buf.getChannelData(0)
  for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
  const source=audio.createBufferSource()
  source.buffer=buf
  source.loop=true
  const filter=audio.createBiquadFilter()
  filter.frequency.value=285
  gain=audio.createGain()
  gain.gain.value=0
  source.connect(filter).connect(gain).connect(audio.destination)
  source.start()
}
function beep(freq){
  if(!audio || muted) return
  const oscillator=audio.createOscillator(), volume=audio.createGain()
  oscillator.frequency.value=freq
  volume.gain.value=.105
  volume.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.26)
  oscillator.connect(volume).connect(audio.destination)
  oscillator.start()
  oscillator.stop(audio.currentTime+.29)
}
function launch(){
  if(!world || f.phase!=='ready') return
  enableAudio()
  clearInput()
  start(f)
  beep(530)
  renderUI()
}
function renderUI(){
  const waiting=f.phase==='ready'
  $('missions').hidden=$('launch').hidden=!waiting
  $('guide').hidden=waiting
  $('control').hidden=$('pause').hidden=!active(f)
  const seconds=Math.floor(Math.abs(f.time)+(f.time<0?.999:0))
  $('sign').textContent=waiting||f.time<0?'T−':'T+'
  $('clock').textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
  $('phase').textContent=({ready:'En espera',countdown:'Cuenta atrás',ascent:'Ascenso',return:f.vy>=0?'Retorno':'Descenso',won:'Captura',lost:'Fin de vuelo'})[f.phase]
  $('counter').textContent=f.phase==='countdown'?seconds:''
  $('alt').textContent=Math.round(f.altitude-20)
  $('speed').textContent=f.phase==='won'?0:Math.round(f.vy)
  $('fuel').textContent=Math.ceil(f.fuel)
  $('fuelBar').style.width=f.fuel+'%'
  if(waiting) return
  const up=!f.mode && !f.separated
  const h=f.altitude-f.target
  $('mission').textContent=up?'Despegue':missions[f.mode].craft
  $('instruction').textContent=up?'Mantén el rumbo':f.vy>0 && f.separated && f.elapsed<3?'Separación':guidance(f)
  $('detail').textContent=up?'Usa ← → para centrar la nave. Separación automática a 480 m.':'Captura en '+Math.max(0,Math.round(h))+' m · Baja a 8 m/s o menos.'
  $('track').lastElementChild.style.left=Math.max(0,Math.min(100,50+f.x*50/30))+'%'
  $('offset').textContent=Math.abs(f.x).toFixed(1)+' m '+(f.x<-0.1?'izq.':f.x>.1?'der.':'centrado')+' · '+Math.abs(f.vx).toFixed(1)+' m/s '+(f.vx<0?'←':'→')
  if(!active(f)){
    $('instruction').textContent=f.phase==='won'?'¡Captura lograda!':'Captura fallida'
    $('detail').textContent=f.reason||'Los brazos de la torre sujetan la etapa.'
  }
}
function clearInput(){
  for(const key in input) input[key]=false
  document.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'))
}
function show(kind){
  clearInput()
  popup=kind
  const won=f.phase==='won'
  const help=kind==='help', end=kind==='end'
  $('content').innerHTML=help?`
    <h2>Manual de vuelo</h2><h1>Cómo jugar</h1>
    <p>En <b>Vuelo completo</b>, el empuje inicial es automático. Mantén el rumbo hasta la separación y recupera el Super Heavy. Las otras dos misiones empiezan en el descenso.</p>
    <p><b>← → o A y D</b> corrigen la posición lateral. Centra la marca naranja en la zona verde.</p>
    <p><b>Espacio o ↑</b> da más empuje al subir. En el descenso, mantén pulsado para frenar y suelta para caer. Sigue los avisos de frenado.</p>
    <p>Entra a <b>±${limits.offset} m</b> del centro, con un descenso de hasta <b>${limits.speed} m/s</b> y una velocidad lateral de hasta <b>${limits.lateral} m/s</b>.</p>
    <p>Arrastra para girar y usa la rueda para acercarte. <b>C</b> cambia la vista. <b>P</b> pausa el vuelo.</p>`:
    end?`<h2>${missions[f.mode].title}</h2><h1>${won?'¡Captura lograda!':'Captura fallida'}</h1>
    <p>${won?'<b>'+f.score+' / 1000 puntos</b> · '+missions[f.mode].craft+' en los brazos de la torre.':f.reason}</p>
    <p>Velocidad vertical <b>${f.vy.toFixed(1)} m/s</b><br>Velocidad lateral <b>${Math.abs(f.vx).toFixed(1)} m/s</b><br>Desvío <b>${Math.abs(f.x).toFixed(1)} m</b></p>
    ${won?'':'<p>Busca el centro (±5 m) y llega a 8 m/s o menos, con menos de 4 m/s de movimiento lateral.</p>'}`:
    '<h2>'+missions[f.mode].title+'</h2><h1>Vuelo en pausa</h1><p>El tiempo y los motores están detenidos.</p>'
  $('actions').replaceChildren()
  function add(label,cb,primary=false){
    const el=document.createElement('button')
    el.textContent=label
    if(primary) el.className='primary'
    el.onclick=()=>{dialog.close();cb()}
    $('actions').append(el)
  }
  if(end) add('Reintentar',()=>{select(f.mode);launch()},true)
  else add(help?'Entendido':'Continuar',()=>{},true)
  if(!help) add('Misiones',()=>select(f.mode))
  dialog.showModal()
}
function close(){
  dialog.close()
  if(popup==='end') select(f.mode)
}
dialog.oncancel=e=>{e.preventDefault();close()}
$('close').onclick=close
$('launch').onclick=launch
$('pause').onclick=()=>show('pause')
$('camera').onclick=camera
$('help').onclick=()=>show('help')
$('sound').onclick=()=>{
  muted=!muted
  $('sound').innerHTML=icon(muted?'mute':'sound')
  $('sound').title=muted?'Activar sonido (M)':'Silenciar (M)'
  $('sound').setAttribute('aria-label',$('sound').title)
  if(!muted){enableAudio();beep(680)}
}
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
function press(key,down){
  input[key]=down
  document.querySelector('[data-key='+key+']').classList.toggle('pressed',down)
}
document.querySelectorAll('[data-key]').forEach(el=>{
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);press(el.dataset.key,true)}
  el.onlostpointercapture=()=>press(el.dataset.key,false)
})
const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'burn',ArrowUp:'burn',KeyW:'burn'}
window.addEventListener('keydown',e=>{
  if(dialog.open||e.ctrlKey||e.metaKey||e.altKey) return
  if(keys[e.code])e.preventDefault()
  if(e.repeat)return
  if(e.code==='Space'&&f.phase==='ready')launch()
  else if(keys[e.code])press(keys[e.code],true)
  else if(e.code==='KeyC')camera()
  else if(e.code==='KeyF')$('full').click()
  else if(e.code==='KeyH')show('help')
  else if(e.code==='KeyM')$('sound').click()
  else if(['KeyP','Escape'].includes(e.code)&&active(f))show('pause')
})
window.addEventListener('keyup',e=>{if(keys[e.code])press(keys[e.code],false)})
window.addEventListener('blur',()=>{
  clearInput()
  if(active(f)&&!dialog.open)show('pause')
})
function tick(now){
  const dt=Math.min(.12,(now-last)/1000)
  last=now
  if(!dialog.open){
    if(active(f)){
      const previous=f.phase, count=Math.floor(f.time)
      carry+=dt
      while(carry>=1/120){step(f,input,1/120);carry-=1/120}
      if(previous==='countdown'&&Math.floor(f.time)!==count)beep(f.time<0?530:910)
      if(previous==='ascent'&&f.separated)beep(740)
      if(!active(f)){
        beep(f.phase==='won'?1100:160)
        endDelay=1.1
      }
      renderUI()
    }
    world.draw(f,dt,view)
    if(endDelay>0){
      endDelay-=dt
      if(endDelay<=0) show('end')
    }
  }
  gain?.gain.setTargetAtTime(muted||dialog.open?0:f.power*1.4,audio.currentTime,.09)
  requestAnimationFrame(tick)
}
select(0)
setup($('world')).then(result=>{
  world=result
  tick(performance.now())
  $('loading').className='done'
}).catch(err=>{
  console.error(err)
  $('loading').querySelector('p').textContent='No se pudo iniciar la escena. Comprueba WebGL 2 y recarga.'
})
