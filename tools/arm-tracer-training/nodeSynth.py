"""Synthetic galaxies with known arms, for the node model (dumpNodeFeatures.ts --synth).
usage: nodeSynth.py <out dir> [count]: <seed>.f32 (800x800 linear) and <seed>.json per galaxy.
Disc plane: radius 1 = outer radius, angle = atan2(Y, X) with image y down."""
import json
import os
import sys

import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as G

N = 800; R = 360.0

def spiral(rng, th0, r0, r1, p0, bend, chir, ds=0.004):
    th=[th0]; lr=[np.log(r0)]; phase=rng.uniform(0,6.28); freq=rng.uniform(.6,1.6); drift=rng.uniform(-1,1)
    s=0.0; t=0.0
    while lr[-1] < np.log(r1) and t < 4*np.pi:
        p=np.clip(p0+bend*(np.sin(freq*t+phase)+drift*(t/3.0-.5)),8,35)
        dth=ds/np.exp(lr[-1])*np.cos(np.radians(p))
        t+=dth; th.append(th[-1]+chir*dth); lr.append(lr[-1]+dth*np.tan(np.radians(p)))
    return np.array(th), np.exp(np.array(lr))

def noise(rng):
    n=rng.normal(size=(N,N))
    f=sum(G(n,s)/G(n,s).std() for s in (1.5,4,10)); return f/f.std()

def make(seed, pure_noise=False):
    rng=np.random.default_rng(seed)
    inc=float(np.radians(rng.uniform(0,60))) if rng.random()>.2 else 0.0
    pa=float(rng.uniform(0,np.pi)); chir=int(rng.choice([-1,1]))
    sigma=float(rng.uniform(.15,.65)); h=float(rng.uniform(.3,.6))
    curves=[]
    if not pure_noise:
        m=int(rng.integers(1,6)); p=float(rng.uniform(10,30)) if m>1 else float(rng.uniform(10,25))
        base=rng.uniform(0,6.28); c=float(rng.uniform(.7,2.2)); r0=float(rng.uniform(.14,.3))
        for i in range(m):
            pi=float(np.clip(p+rng.uniform(-3,3),8,35)); bend=float(rng.uniform(0,6)) if rng.random()<.7 else 0.0
            r1=float(rng.uniform(.72,.95))
            th,r=spiral(rng,base+2*np.pi*i/m+rng.uniform(-.25,.25)*(2/m),r0*rng.uniform(.9,1.15),r1,pi,bend,chir)
            spacing=2*np.pi*np.tan(np.radians(pi))/max(m,2)*.55
            w=float(min(rng.uniform(.05,.13), .5*spacing))
            curves.append(dict(kind='arm',th=th,r=r,w=max(w,.035),c=c*rng.uniform(.75,1.2),p=pi))
        arms=list(curves)
        # branches and spurs leave an arm toward larger radius at a higher pitch
        for kind,count in (('branch',int(rng.integers(0,2)) if m<4 else 0),('spur',int(rng.integers(0,5)))):
            for _ in range(count):
                a=arms[int(rng.integers(len(arms)))]; k=int(rng.uniform(.2,.6)*len(a['r']))
                pp=float(min(35,a['p']+rng.uniform(9,16)))
                if pp-a['p']<6: continue
                if kind=='branch': r1=min(.93,a['r'][k]*np.exp(np.tan(np.radians(pp))*rng.uniform(1.4,2.4)))
                else: r1=min(.93,a['r'][k]*np.exp(np.tan(np.radians(pp))*rng.uniform(.4,.75)))
                th,r=spiral(rng,a['th'][k],a['r'][k],r1,pp,0,chir)
                if len(r)<10 or r[-1]-r[0]<.05: continue
                curves.append(dict(kind=kind,th=th,r=r,w=a['w']*(.8 if kind=='branch' else .55),c=a['c']*(.9 if kind=='branch' else .7),p=pp))
    for cv in curves:
        x=cv['r']*np.cos(cv['th']); y=cv['r']*np.sin(cv['th'])
        s=np.concatenate([[0],np.cumsum(np.hypot(np.diff(x),np.diff(y)))]); L=s[-1]
        amp=1+.25*np.sin(s/L*rng.uniform(3,9)+rng.uniform(0,6))
        amp*=np.clip(s/.04,0,1)*np.clip((L-s)/.06,0,1) if cv['kind']=='arm' else np.clip((L-s)/.04,0,1)
        gap=np.zeros(len(s),bool)
        if cv['kind']!='spur':
            for _ in range(int(rng.integers(0,3))):
                c0=rng.uniform(.2,.8)*L; gl=rng.uniform(.04,.13)
                d=np.abs(s-c0); amp*=np.clip((d-gl/2)/.02,0,1)*.9+.1; gap|=d<gl/2
        cv.update(xy=np.stack([x,y],1),amp=amp,gap=gap,s=s,width=cv['w']*(1+.2*(s/L-.5)*rng.uniform(-1,1.5)))
    yy,xx=np.mgrid[:N,:N]-N/2.0
    cp,sp=np.cos(pa),np.sin(pa)
    X=(cp*xx+sp*yy)/R; Y=(-sp*xx+cp*yy)/R/np.cos(inc)
    r=np.hypot(X,Y); P=np.stack([X.ravel(),Y.ravel()],1)
    exc=np.zeros(N*N)
    for cv in curves:
        d,i=cKDTree(cv['xy']).query(P,distance_upper_bound=.25,workers=1)
        ok=np.isfinite(d); g=np.zeros(N*N); ii=i[ok]
        g[ok]=cv['c']*cv['amp'][ii]*np.exp(-4*np.log(2)*(d[ok]/cv['width'][ii])**2)
        exc=np.maximum(exc,g)
    rb=np.minimum((r.ravel()*100).astype(int),199); mean=np.bincount(rb,exc,200)/np.maximum(1,np.bincount(rb,minlength=200))
    for cv in curves:
        rr=np.hypot(*cv['xy'].T); cv['con']=(1+cv['c']*cv['amp'])/(1+np.interp(rr,(np.arange(200)+.5)/100,mean))-1
    disc=np.exp(-r/h)*np.clip((1.08-r)/.15,0,1)
    img=disc*(1+exc.reshape(N,N))*np.maximum(0,1+sigma*noise(rng))
    for _ in range(int(rng.integers(20,80))):
        x0,y0=rng.integers(5,N-5,2); img[y0-2:y0+3,x0-2:x0+3]+=rng.uniform(.2,1.0)*np.outer(*[np.exp(-np.arange(-2,3)**2/2)]*2)
    img+=.01*rng.normal(size=img.shape)
    img=np.clip(img/np.percentile(img,99.7),0,1)
    geom=dict(cx=N/2,cy=N/2,radius=R,inclination=inc,positionAngle=pa)
    return img.astype(np.float32), geom, curves, dict(sigma=sigma,inc=np.degrees(inc),m=len([c for c in curves if c['kind']=='arm']))


def plane(curve):
    """A curve as the dumper reads truth: dense x, y, FWHM, and whether the stretch counts."""
    s = curve['s']
    return dict(x=curve['xy'][:, 0].round(4).tolist(), y=curve['xy'][:, 1].round(4).tolist(),
                width=round(float(np.median(curve['width'])), 4),
                unsure=[bool(curve['kind'] == 'spur' or g) for g in curve['gap'][:len(s)]])


if __name__ == '__main__':
    out, count = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 56
    os.makedirs(out, exist_ok=True)
    # Half arms in noise, half noise alone.
    for seed in range(1000, 1000 + 2 * count):
        image, geometry, curves, _ = make(seed, pure_noise=seed >= 1000 + count)
        image.astype('<f4').tofile(f'{out}/{seed}.f32')
        with open(f'{out}/{seed}.json', 'w') as f:
            json.dump(dict(size=N, **geometry, curves=[plane(c) for c in curves]), f)
