import test from 'node:test'
import assert from 'node:assert/strict'
import { createFlight, step, active, guidance, missions, start } from '../src/flight.js'

const idle={left:false,right:false,burn:false}
const dt=1/120
function simulate(mode, assist=true) {
  const f=createFlight(mode)
  start(f)
  for(let i=0;i<1200 && active(f);i++){
    // Eight control updates per second, as opposed to perfect per-frame input.
    const control=assist?{
      left:f.x+f.vx>1,right:f.x+f.vx< -1,
      burn:f.phase==='return'&&guidance(f)==='Frena ahora'
    }:idle
    for(let j=0;j<15;j++)step(f,control,dt)
  }
  return f
}
missions.forEach((m,i)=>{
  test(m.title+' permite una captura manual',()=>{
    const f=simulate(i)
    assert.equal(f.phase,'won')
    assert.equal(f.separated,i===0)
    assert.ok(f.fuel>0 && f.fuel<100)
    assert.ok(f.score>0 && f.score<=1000)
    assert.equal(f.altitude,m.target)
  })
  test(m.title+' falla sin pilotaje',()=>assert.equal(simulate(i,false).phase,'lost'))
})
test('El reloj de cuenta atrás no consume combustible',()=>{
  const f=createFlight()
  start(f)
  for(let j=0;j<359;j++) step(f,idle,dt)
  assert.equal(f.phase,'countdown')
  assert.equal(f.altitude,20)
  assert.equal(f.fuel,100)
})
test('La captura comprueba velocidad vertical, lateral y desvío',()=>{
  for(const failure of [{vy:-10},{vx:6},{x:6}]){
    const f=Object.assign(createFlight(1),{phase:'return',altitude:28.001,x:0,vy:-3},failure)
    step(f,idle,dt)
    assert.equal(f.phase,'lost')
    assert.ok(f.reason)
  }
})
test('El combustible agotado impide volver a encender el motor',()=>{
  const f=Object.assign(createFlight(2),{phase:'return',fuel:0})
  step(f,{...idle,burn:true},dt)
  assert.equal(f.power,0)
  assert.ok(f.vy<0)
})
