"""Panorama cilíndrico y ruido para el mar. Requiere numpy y Pillow."""
from pathlib import Path
import numpy as np
from PIL import Image

base = Path(__file__).resolve().parents[1] / "public"
rng = np.random.default_rng(510)
W, H = 8192, 1536

def noise(w,h,width=W,height=H):
    a = rng.random((h,w),dtype=np.float32)
    return np.asarray(Image.fromarray(np.tile(a,(1,3))).resize((width,height),Image.Resampling.BICUBIC,box=(w,0,2*w,h)))

def fbm(w,h,n=8):
    a=0
    for i in range(n):
        a=a+ (noise(w,h)-.5)*.59**i
        w,h=min(w*2,W),min(h*2,H)
    return a

def sat(x):
    return np.clip(x,0,1)

def mix(c,d,t):
    return c+(d-c)*sat(t)

def rgb(r,g,b):
    return np.array([r,g,b],np.float32)

# View angle in radians, measured from the horizon
x=np.linspace(-np.pi,np.pi,W,dtype=np.float32)[None,:]
y=np.linspace(1.08,-.08,H,dtype=np.float32)[:,None]
dx=x+.065
dist=(dx*dx+(y-.060)**2)**.5
glow=np.exp(-dist*4)
height=[-.08,0,.06,.14,.28,.47,.72,1.08]
colors=[[255,174,112],[255,189,123],[253,184,133],[216,162,144],[123,144,164],[66,102,136],[36,65,100],[18,37,68]]
sky=np.stack([np.interp(y,height,ch) for ch in zip(*colors)],axis=-1).astype('f')
sky=sky+glow[:,:,None]*rgb(118,98,44)
for i,(w,h,threshold) in enumerate([(10,6,.09),(16,11,.14),(26,25,.21),(55,68,.12)]):
    field=fbm(w,h)
    if i==0:
        alpha=sat(field*1.7)*.36
        sky=mix(sky,rgb(255,190,158),alpha[:,:,None])
        continue
    # Depth and sunlight on ridges of broken cloud banks
    d=[0,42,22,10][i]
    lim=[0,.83,.3,.12][i]
    field-=threshold+.36*sat(y/lim-.52)+.18*sat(1-y/.08)
    a=sat(field*5)*sat((lim-y)*12)*sat(y*32)
    ix=(np.arange(W)-np.sign(dx)*d).astype(int)%W
    light=0
    for k in [1,2,4]:
        shade=np.roll(field,-int(d*.56/k),axis=0)[:,((np.arange(W)-np.sign(dx)*d/k).astype(int)%W)[0]]
        light+=sat((field-shade)*2.7+.04)*sat(.95-shade*3)/3
    dark=mix(rgb(48,64,91),rgb(206,129,106),np.exp(-np.maximum(y,0)*8)[:,:,None])
    dark=dark+glow[:,:,None]*rgb(114,66,22)
    colour=mix(dark,rgb(255,186,141)+glow[:,:,None]*rgb(115,80,35),
               (light*1.45+sat(.24-field)*.85+field*.09)[:,:,None])
    sky=mix(sky,colour,(a*.93)[:,:,None])
sky+=np.exp(-dist[:,:,None]*17)*rgb(106,96,65)
sky+=np.exp(-dist[:,:,None]*57)*rgb(130,134,110)
sky+=sat((.015-dist[:,:,None])*1400)*rgb(255,255,255)
sky+=rng.standard_normal((H,W,1),dtype='f')*1.1
Image.fromarray(np.clip(sky,0,255).astype('uint8')).save(base/'cielo.jpg',quality=95,subsampling=0)
n=sum((noise(2**i,2**i,1024,1024)-.5)*.78**(i-3) for i in range(3,11))
Image.fromarray(np.uint8(sat(n*.36+.5)*255)).save(base/'ruido.png')
