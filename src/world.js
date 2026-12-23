import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const V=T.Vector3
const clamp=T.MathUtils.clamp
const azimuth=.409
const side=new V(Math.cos(azimuth),0,-Math.sin(azimuth))
const sun=new V(-.065,.06,-1).normalize()
const asset=name=>window.starbaseFiles?.[name] ?? import.meta.env.BASE_URL+name
const vertexShader=`
  varying vec3 wp;
  void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    wp=w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
  }`
function atmosphere(scene,sky,noise) {
  const uniforms={sky:{value:sky},noise:{value:noise},time:{value:0}}
  const skyMat=new T.ShaderMaterial({uniforms,vertexShader,side:T.BackSide,depthWrite:false,
    fragmentShader:`
    uniform sampler2D sky;
    varying vec3 wp;
    void main(){
      vec3 v=normalize(wp-cameraPosition);
      float u=atan(v.x,-v.z)/6.283185+.5;
      float h=asin(v.y);
      vec3 color=texture2D(sky,vec2(u,clamp((h+.08)/1.16,.001,.999))).rgb;
      color=mix(color,vec3(.071,.145,.267),smoothstep(.89,1.17,h));
      color=mix(color,vec3(.99,.71,.48),1.-smoothstep(-.022,.01,h));
      float d=distance(v,normalize(vec3(-.065,.06,-1.)));
      color=mix(color,vec3(1.,.88,.59),1.-smoothstep(.014,.12,d));
      color+=vec3(.01,.075,.16)*exp(-d*41.);
      color=mix(color,vec3(1.,1.,.91),1.-smoothstep(.015,.0165,d));
      gl_FragColor=vec4(color,1.);
    }`})
  const dome=new T.Mesh(new T.SphereGeometry(17000,48,32),skyMat)
  dome.renderOrder=-10
  scene.add(dome)
  const sea=new T.Mesh(new T.PlaneGeometry(32000,32000),new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader:`
    varying vec3 wp;
    uniform float time;
    uniform sampler2D noise;
    float n(vec2 q){return texture2D(noise,q).r-.5;}
    void main(){
      vec3 d=normalize(wp-cameraPosition);
      vec2 p=wp.xz;
      float t=time*.0025;
      float chop=n(p*vec2(.005,.04)+t)+n(p*vec2(.003,.009)-t)+n(p*vec2(.00056,.0009)+t);
      float roll=n(p*.0008);
      float glint=abs(d.x+.065+chop*.19+roll*.06)+max(0.,d.z);
      float s=exp(-glint*28.)*exp(-abs(d.y+.06)*4.);
      vec3 blue=mix(vec3(.11,.22,.29),vec3(.98,.66,.48),exp(d.y*7.));
      blue+=vec3(.95,.69,.27)*(s*1.48+exp(-glint*6.)*.31);
      blue+=vec3(.28,.23,.19)*(chop+roll*.38);
      gl_FragColor=vec4(mix(blue,vec3(1.,.74,.53),smoothstep(800.,5200.,length(wp-cameraPosition))),1.);
    }`}))
  sea.position.y=-2.11
  sea.rotation.x=-Math.PI/2
  scene.add(sea)
  // Capture a high dynamic range approximation of the bright horizon in the metal.
  const w=512,h=256,data=new Float32Array(w*h*4)
  const dir=new V()
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){
    const a=(i/w-.5)*2*Math.PI,b=(j/h-.5)*Math.PI
    dir.set(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b))
    const light=8*Math.pow(Math.max(0,dir.dot(sun)),80)+38*Math.pow(Math.max(0,dir.dot(sun)),800)
    const streak=2.8*Math.pow(Math.max(0,-dir.x*.8+dir.z*.6),30)
    const skyLevel=b>0 ? .62+.77*Math.exp(-b*3):.16
    const c=skyLevel*(.68+.28*Math.sin(6*a)+.17*Math.sin(11*a))+streak
    data.set([c+light,c*.94+light*.54,c*.98+light*.27,1],4*(j*w+i))
  }
  const env=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
  env.mapping=T.EquirectangularReflectionMapping
  env.needsUpdate=true
  scene.environment=env
  return (camera,t)=>{dome.position.copy(camera.position); uniforms.time.value=t}
}
function surface(m,noise) {
  if(!['Dune','Soil','Slab','Marsh','Asphalt','Heatshield'].includes(m.name)) return
  m.onBeforeCompile=s=>{
    s.uniforms.grain={value:noise}
    s.vertexShader='varying vec3 point;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n point=position;')
    const grain=m.name==='Heatshield' ?
      `vec2 cell=fract(vec2(atan(point.z,point.x)*4.5,point.y)*4.);
       diffuseColor.rgb*=.78+.24*smoothstep(.02,.1,min(cell.x,cell.y));` :
      `vec2 uvG=point.xz;
       diffuseColor.rgb*=.15+texture2D(grain,uvG*.002).r*.87+texture2D(grain,uvG*.035).r*.65;
       float shadow=min(length(uvG),length(uvG-vec2(-28.,-5.)));
       diffuseColor.rgb*=.23+.77*smoothstep(6.,24.,shadow);
       diffuseColor.rgb*=.53+.47*smoothstep(6.,18.,length(uvG-clamp(uvG,vec2(-111.,-19.),vec2(-66.,-2.))));`
    s.fragmentShader='uniform sampler2D grain; varying vec3 point;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+grain)
  }
  m.customProgramCacheKey=()=>m.name
}
function effects(scene,noise){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const cx=canvas.getContext('2d')
  const g=cx.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.15,.8],[.46,.32],[.8,.065],[1,0]]) g.addColorStop(r,'rgba(255,255,255,'+a+')')
  cx.fillStyle=g
  cx.fillRect(0,0,128,128)
  const map=new T.CanvasTexture(canvas)
  function puff(color,add=false){
    const sprite=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,
      blending:add?T.AdditiveBlending:T.NormalBlending}))
    scene.add(sprite)
    return sprite
  }
  const glow=puff(0xff7a30,true)
  const beacons=[[-31,162,-5],[-22,149,1],[-34,149,1],[-34,149,-11],[-144,76,-65],[-210,94,-110],[110,37,-48]].map(position=>{
    const light=puff(0xff3010,true)
    light.position.set(...position)
    light.scale.setScalar(5)
    return light
  })
  for(const x of [-116,-82,-40,28,56]){
    for(const z of [-39,77]){
      const halo=puff(0xffb956,true)
      halo.position.set(x,1,z)
      halo.scale.setScalar(5)
    }
  }
  const lamp=new T.PointLight(0xff7539,0,95)
  scene.add(lamp)
  const vapour=Array.from({length:46},()=>puff(0xe3ebfa))
  const exhaust=Array.from({length:90},()=>puff(0xffe4cd))
  const jet=new T.Mesh(new T.CylinderGeometry(1,.035,1,28,32,true).translate(0,-.5,0),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{noise:{value:noise},time:{value:0}},
    vertexShader:`
      varying vec2 v; uniform float time;
      void main(){
        v=uv;
        vec3 p=position;
        float t=1.-v.y;
        p.xz*=1.+.13*sin(t*43.-time*10.)+.7*t;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D noise; uniform float time;
      void main(){
        float n=texture2D(noise,vec2(v.x*.3,v.y*.45+time*.74)).r;
        float h=clamp(v.y+n*.4-.2,0.,1.);
        vec3 c=mix(vec3(1.,.28,.06),vec3(1.,.74,.55),h);
        c=mix(c,vec3(.56,.61,1.),smoothstep(.72,1.,h));
        gl_FragColor=vec4(c*1.5,smoothstep(0.,.6,h));
      }`
  }))
  scene.add(jet)
  return (f,t,craft)=>{
    beacons.forEach(p=>p.material.opacity=.2+.8*Math.max(0,Math.cos(t*4))**4)
    const power=f.power || (f.phase==='countdown' && !f.mode ? clamp(1+f.time*1.6,0,1):0)
    const launch=!f.mode && !f.separated
    const r=launch?4.1:1.66
    const len=(launch?69:31)*power*(.94+.09*Math.sin(t*65))
    jet.visible=glow.visible=power>0
    jet.position.copy(craft.position)
    jet.quaternion.copy(craft.quaternion)
    jet.scale.set(r,len,r)
    jet.material.uniforms.time.value=t
    glow.position.copy(jet.position)
    glow.position.y-=r*2
    glow.scale.setScalar(r*9)
    glow.material.opacity=power*.88
    lamp.position.copy(glow.position)
    lamp.intensity=power*3200
    vapour.forEach((p,i)=>{
      p.visible=launch && f.altitude<65
      if(!p.visible)return
      const a=(t*.36+i*.174)%1
      p.position.set(-4-a*11, (i%2?85:37)-a*6+Math.sin(i*3)*a*3,1+a*3)
      p.scale.setScalar(2+a*12)
      p.material.opacity=(1-a)*.36
    })
    exhaust.forEach((p,i)=>{
      const age=(i*.037+t*.25)%1
      const birth=f.time-age*4
      p.visible=launch && f.phase!=='ready' && birth>-.47 && birth<4.4
      if(!p.visible)return
      const radius=age*(61+19*Math.sin(i*5))
      p.position.set(Math.cos(i*18)*radius,6+age*(9+Math.cos(i)*16),Math.sin(i*18)*radius)
      p.material.opacity=Math.min(1,1.38-age*1.45)
      p.scale.setScalar(18+age*52)
    })
  }
}
export async function setup(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  const scene=new T.Scene()
  scene.fog=new T.FogExp2(0xf5c2a1,.00081)
  const camera=new T.PerspectiveCamera(45,1,.4,20000)
  const loader=new T.TextureLoader()
  const [model,sky,noise]=await Promise.all([new GLTFLoader().loadAsync(asset('starbase.glb')),loader.loadAsync(asset('cielo.jpg')),loader.loadAsync(asset('ruido.png'))])
  sky.wrapS=noise.wrapS=noise.wrapT=T.RepeatWrapping
  scene.add(model.scene)
  const updateSky=atmosphere(scene,sky,noise)
  const updateFx=effects(scene,noise)
  const directional=new T.DirectionalLight(0xffce94,3.35)
  directional.position.set(125,74,-138)
  const fill=new T.DirectionalLight(0xc4dafa,1.27)
  fill.position.set(-55,41,39)
  scene.add(directional,fill,new T.HemisphereLight(0xe7edff,0xffaf7e,.89))
  const name=id=>scene.getObjectByName(id)
  const boost=name('SuperHeavy'), ship=name('Starship'), carrier=name('Carriage')
  const left=name('ArmL'), right=name('ArmR'),qd=name('QuickDisconnect')
  const materials=new Set()
  model.scene.traverse(o=>{
    if(o.isMesh) materials.add(o.material)
  })
  materials.forEach(m=>surface(m,noise))
  const orbit={angle:0,height:0,zoom:1}
  let drag=null
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY}
  }
  canvas.onpointermove=e=>{
    if(!drag) return
    orbit.angle-=(e.clientX-drag.x)*.006
    orbit.height=clamp(orbit.height+(e.clientY-drag.y)*.004,-.49,1.1)
    drag={x:e.clientX,y:e.clientY}
  }
  canvas.onlostpointercapture=()=>drag=null
  canvas.onwheel=e=>{orbit.zoom=clamp(orbit.zoom*Math.exp(e.deltaY*.001),.28,2.6)}
  let quality=1, slowFrames=0
  function resize(){
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65,1950/innerWidth)*quality)
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight
    camera.fov=camera.aspect<.78 ? 54 : 46
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize',resize)
  const point=new V(), axis=new V(-side.z,0,side.x)
  let anim=0,prev=null,caughtAt=0
  return {
    reset(){Object.assign(orbit,{angle:0,height:0,zoom:1})},
    draw(f,dt,view) {
      // Reduce fill rate on integrated GPUs only when real-time motion needs it.
      if(['ready','won','lost'].includes(f.phase) && quality<1){
        quality=1
        slowFrames=0
        resize()
      } else if(['countdown','ascent','return'].includes(f.phase) && quality>.51){
        slowFrames=dt>.047 ? slowFrames+1 : Math.max(0,slowFrames-1)
        if(slowFrames>=9){quality*=.75; slowFrames=0;resize()}
      }
      anim+=dt
      const capture=f.phase==='won'
      const returning=f.mode!==0 || f.separated
      const flying=f.mode===2?ship:boost
      const since=f.time-f.sepTime
      const transition=f.mode ? 1 : f.separated? T.MathUtils.smoothstep(since,0,4):0
      boost.visible=f.mode!==2
      ship.visible=f.mode!==1 && (!f.separated || since<6)
      flying.position.copy(side).multiplyScalar(f.x)
      flying.position.y=f.altitude
      flying.quaternion.setFromAxisAngle(axis,-f.tilt)
      if(capture){
        const settle=1-Math.exp(-Math.max(0,anim-caughtAt)*5)
        flying.position.addScaledVector(side,-f.x*settle)
        flying.quaternion.setFromAxisAngle(axis,-f.tilt*(1-settle))
      } else caughtAt=anim
      if(!f.mode){
        ship.quaternion.copy(boost.quaternion)
        if(!f.separated) ship.position.set(0,71,0).applyQuaternion(boost.quaternion).add(boost.position)
        else {
          ship.position.copy(side).multiplyScalar(f.sepX+f.sepVX*since+since*since*2)
          ship.position.y=f.sepAltitude+f.sepVY*since+7*since*since
          ship.rotation.z=-.058*since
        }
      }
      carrier.position.y=returning ? f.target+(f.mode===2?34:62) :129
      const closing=capture
      const ease=prev===f ? 1-Math.exp(-dt*4.3):1
      left.rotation.y+=(-.24-(closing?.04:.39)-left.rotation.y)*ease
      right.rotation.y+=(-.24+(closing?.04:.39)-right.rotation.y)*ease
      qd.rotation.y+=((returning||f.phase!=='ready'?.96:0)-qd.rotation.y)*ease
      const close=returning?1-T.MathUtils.smoothstep(f.altitude-f.target,0,140):0
      const focus=f.mode===2?22:33
      const rise=T.MathUtils.smoothstep(f.altitude,20,128)
      const aimHeight=T.MathUtils.lerp(57-28*rise,focus+close*6,transition)
      point.copy(flying.position)
      point.y+=aimHeight
      point.addScaledVector(side,-9+transition*8-close*8)
      let distance=T.MathUtils.lerp(229+32*rise,141+close*38,transition)
      let angle=azimuth, pitch=T.MathUtils.lerp(-.15+.38*rise,.23-.32*close,transition)
      if(view===1){angle=-.78; pitch=-.22;distance*=.76}
      if(view===2){angle=1.09;pitch=.75;distance*=1.19}
      if(view===3){angle=2.76;pitch=.035;distance*=.51;point.y+=21}
      if(camera.aspect<.78) distance*=1.15
      angle+=orbit.angle
      pitch=clamp(pitch+orbit.height,-.72,1.42)
      distance*=orbit.zoom
      camera.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(distance).add(point)
      camera.position.y=Math.max(3,camera.position.y)
      camera.lookAt(point)
      updateSky(camera,anim)
      updateFx(f,anim,flying)
      renderer.render(scene,camera)
      prev=f
    }
  }
}
