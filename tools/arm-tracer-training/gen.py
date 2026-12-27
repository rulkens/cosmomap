"""Synthetic disc galaxies with exact truth, rendered straight onto the log-polar grid."""
import numpy as np, os
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as G, gaussian_filter1d as G1
from scipy.spatial import cKDTree
from grid import *
# Real arm-free texture from bank.py; train.py names the file before its workers start.
BANK=np.load(os.environ['ARM_BANK']) if 'ARM_BANK' in os.environ else None
ONU,ONT=NU//2,NT//2
F4=4*np.log(2)

def smooth_noise(rng,n,sig):
    x=G1(rng.normal(size=n+int(6*sig)),sig,mode='wrap')[:n]
    return x/(x.std()+1e-9) if n>8 else x

def walk(rng,th0,u0,chir,p0,uend,maxturn,ds=.006,wob=1.0,event=True):
    n=int(maxturn/ds)+1
    s=np.arange(n)*ds
    p=np.full(n,p0,float)
    p+=wob*(rng.uniform(0,7)*np.sin(rng.uniform(.5,2.5)*s+rng.uniform(0,6))+rng.uniform(0,4)*np.sin(rng.uniform(2,5)*s+rng.uniform(0,6)))
    if event and rng.random()<.3:     # a stretch that runs flat (ring-like) or turns back, or kinks
        a=rng.uniform(.3,3.5); L=rng.uniform(.4,1.8); tgt=rng.choice([0,0,rng.uniform(-18,-5),rng.uniform(30,48)])
        k=np.clip((s-a)/.25,0,1)*np.clip((a+L-s)/.25,0,1) if rng.random()<.6 else np.clip((s-a)/.3,0,1)
        p=p*(1-k)+tgt*k
    p=np.radians(np.clip(p,-25,55))
    th=th0+chir*np.concatenate([[0],np.cumsum(ds*np.cos(p[:-1]))])
    u=u0+np.concatenate([[0],np.cumsum(ds*np.sin(p[:-1]))])
    stop=np.nonzero((u>uend)|(u<np.log(.045)))[0]
    m=stop[0] if len(stop) else n
    return th[:m],u[:m]

class Curve:
    def __init__(s,kind,th,u,w,amp,asym=1.0,ds=.006):
        s.kind,s.th,s.u,s.w,s.amp,s.asym=kind,th,u,w,amp,asym; s.ds=ds   # w: FWHM in disc units per point

def widths(rng,u,a,b,swell):
    r=np.exp(u)
    w=(a+b*r)*np.exp(swell*smooth_noise(rng,len(u),rng.uniform(30,90)))
    return np.clip(w,.035*r+.004,.6*r)

def layout(rng):
    meta=dict(bar=None,rings=[])
    n=int(rng.choice(7,p=[.09,.07,.37,.15,.18,.08,.06]))
    chir=int(rng.choice([-1,1]))
    curves=[]
    p0=float(rng.uniform(6,34)) if rng.random()<.92 else float(rng.uniform(0,8))
    wa=rng.uniform(.01,.07); wb=rng.uniform(0,.22); swell=rng.uniform(.05,.45)
    base=rng.uniform(0,2*np.pi)
    bar=None
    if rng.random()<(.4 if n>=2 else .12):
        bar=(rng.uniform(0,2*np.pi), rng.uniform(.13,.5)); meta['bar']=bar
    r0all=rng.uniform(.06,.32)
    spacing=2*np.pi/max(n,1)
    for i in range(n):
        if bar and i<2:
            th0=bar[0]+np.pi*i+rng.normal(0,.08); u0=np.log(bar[1]*rng.uniform(.9,1.1))
        else:
            th0=base+spacing*i+rng.normal(0,.18)*spacing
            u0=np.log(r0all*rng.uniform(.8,1.6))
            if rng.random()<.15: u0=np.log(rng.uniform(.25,.6))
        uend=np.log(rng.uniform(.6,1.15)) if rng.random()<.85 else np.log(rng.uniform(.4,.7))
        th,u=walk(rng,th0,u0,chir,p0+rng.normal(0,3),uend,rng.uniform(.8*np.pi,2.8*np.pi))
        if len(u)<60: continue
        w=widths(rng,u,wa,wb,swell)*rng.uniform(.8,1.25)
        L=len(u)*.006; s=np.arange(len(u))*.006
        amp=rng.uniform(.6,1.25)*np.exp(.3*smooth_noise(rng,len(u),rng.uniform(25,80)))
        curves.append(Curve('arm',th,u,w,amp,float(np.clip(np.exp(rng.normal(0,.3)),.55,1.8))))
    arms=list(curves)
    if arms:
        for kind,count,pwin in (('arm',rng.choice(3,p=[.65,.25,.1]),None),('spur',rng.integers(0,7) if rng.random()<.6 else 0,None)):
            for _ in range(int(count)):
                a=arms[rng.integers(len(arms))]
                k=int(rng.uniform(.15,.75)*len(a.u))
                dp=rng.uniform(11,32)
                local=np.degrees(np.arctan2(a.u[min(k+20,len(a.u)-1)]-a.u[max(k-20,0)], abs(a.th[min(k+20,len(a.th)-1)]-a.th[max(k-20,0)])+1e-6))
                pp=min(52,local+dp)
                length=rng.uniform(.8,3.0) if kind=='arm' else rng.uniform(.14,.6)
                th,u=walk(rng,a.th[k],a.u[k],chir,pp,np.log(1.05),length,wob=.5,event=False)
                if len(u)<(60 if kind=='arm' else 22): continue
                f=rng.uniform(.6,.9) if kind=='arm' else rng.uniform(.35,.65)
                w=np.maximum(a.w[k]*f*np.exp(.2*smooth_noise(rng,len(u),30)),.035*np.exp(u))
                amp=np.full(len(u),a.amp[k]*(rng.uniform(.65,.95) if kind=='arm' else rng.uniform(.5,.9)))
                curves.append(Curve(kind,th,u,w,amp,1.0))
    # rings: closed, or nearly
    if rng.random()<.09:
        rr=np.log(rng.uniform(.15,.75)); t=np.arange(0,2*np.pi*rng.uniform(.85,1.0),.006); t0=rng.uniform(0,6.28)
        u=rr+rng.uniform(0,.12)*np.cos(2*(t-rng.uniform(0,3)))
        curves.append(Curve('arm',t0+chir*t,u,widths(rng,u,wa,wb,swell*.6),np.full(len(u),rng.uniform(.6,1.2)),1.0))
    for c in curves:
        s=np.arange(len(c.u))*.006; L=s[-1]
        fin=rng.uniform(.05,.3); fout=rng.uniform(.1,.6)
        ramp=np.clip((L-s)/fout+.25,0,1)
        if c.kind=='arm': ramp*=np.clip(s/fin+.3,0,1)
        c.amp=c.amp*ramp
        c.gap=np.zeros(len(s))
        if c.kind=='arm' and rng.random()<.45:
            for _ in range(int(rng.integers(1,3))):
                c0=rng.uniform(.15,.85)*L; gl=rng.uniform(.06,.3)
                k=np.clip((np.abs(s-c0)-gl/2)/.05,0,1); f=rng.uniform(.0,.5)
                c.amp*=f+(1-f)*k
    return curves,chir,p0,meta

KINDS=('spiral','lenticular','irregular','magellanic','web')

def special_layout(rng,kind):
    """Arm-free lenticulars and irregulars, and the Magellanic type's one stubby arm."""
    meta=dict(type=kind,bar=None,rings=[])
    chir=int(rng.choice([-1,1])); curves=[]
    if kind=='web':
        return curves,chir,float(rng.uniform(5,35)),meta
    if kind=='lenticular':
        if rng.random()<.35: meta['bar']=(rng.uniform(0,6.28),rng.uniform(.12,.5))
        return curves,chir,float(rng.uniform(5,25)),meta
    a=rng.uniform(0,6.28); rl=rng.uniform(.12,.4)
    off=rng.uniform(.03,.25); oa=rng.uniform(0,6.28)
    bc=(off*np.cos(oa),off*np.sin(oa))
    if kind=='magellanic' or rng.random()<.6: meta['bar']=(a,rl); meta['bc']=bc
    p0=float(rng.uniform(12,40))
    if kind=='magellanic':
        sx=bc[0]+rl*np.cos(a); sy=bc[1]+rl*np.sin(a)
        th,u=walk(rng,np.arctan2(sy,sx),np.log(max(np.hypot(sx,sy),.07)),chir,p0,np.log(rng.uniform(.6,1.05)),rng.uniform(1.4,3.2),event=False)
        if len(u)>=60:
            w=widths(rng,u,rng.uniform(.04,.14),rng.uniform(.05,.25),rng.uniform(.1,.4))
            amp=rng.uniform(.8,1.3)*np.exp(.3*smooth_noise(rng,len(u),40))
            curves.append(Curve('arm',th,u,w,amp,float(np.clip(np.exp(rng.normal(0,.35)),.55,1.8))))
    return curves,chir,p0,meta

def scatter_clumps(rng,I,chir,unit):
    """Star-forming clumps, groups and short chains that belong to no arm."""
    k=np.zeros((NU,NT),np.float32)
    def put(x,y,n,spread,amp):
        px=x+rng.normal(0,spread,n); py=y+rng.normal(0,spread,n)
        r=np.hypot(px,py); ok=(r>RMIN)&(r<1.05)
        ri=np.clip(((np.log(r[ok])-UMIN)/DU).astype(int),0,NU-1); ti=((np.arctan2(py[ok],px[ok])%(2*np.pi))/DT).astype(int)%NT
        np.add.at(k,(ri,ti),(amp*np.exp(rng.normal(0,.6,ok.sum()))).astype(np.float32))
    for _ in range(int(rng.integers(6,45))):
        r=rng.uniform(.05,1)**.8; t=rng.uniform(0,6.28)
        put(r*np.cos(t),r*np.sin(t),int(rng.integers(5,120)),rng.uniform(.008,.06),rng.uniform(.3,2.5))
    for _ in range(int(rng.integers(0,6))):        # chains
        r=rng.uniform(.15,.85); t=rng.uniform(0,6.28); x,y=r*np.cos(t),r*np.sin(t)
        d=rng.uniform(0,6.28); step=rng.uniform(.04,.11); amp=rng.uniform(1,4)
        for _ in range(int(rng.integers(3,7))):
            put(x,y,int(rng.integers(15,90)),rng.uniform(.01,.03),amp)
            d+=rng.normal(0,.45); x+=step*np.cos(d); y+=step*np.sin(d)
    r=np.exp(U)
    k=.6*G(k,1.0,mode=('nearest','wrap'))+.4*G(k,3.0,mode=('nearest','wrap'))
    return I+unit*k*3

def raster(c):
    """EDT of a curve on the grid. -> rows slice, distance (ln units), signed side, point index."""
    u=c.u; col=(c.th%(2*np.pi))/DT-.5; row=(u-UMIN)/DU-.5
    reach=int(np.ceil((c.w/np.exp(u)).max()*1.6/DU))+6
    r0=int(np.floor(row.min()))-reach; r1=int(np.ceil(row.max()))+reach
    a,b=max(r0,0),min(r1,NU)
    if b<=a: return None
    pad=int(min(reach+2,NT//2))
    H=b-a+2*pad; W=NT+2*pad
    seed=np.ones((H,W),bool); idx=np.zeros((H,W),np.int32)
    ri=np.round(row).astype(int)-a+pad; ci=np.round(col).astype(int)%NT
    for shift in (-NT,0,NT):
        cc=ci+shift+pad
        ok=(ri>=0)&(ri<H)&(cc>=0)&(cc<W)
        seed[ri[ok],cc[ok]]=False; idx[ri[ok],cc[ok]]=np.nonzero(ok)[0]
    if seed.all(): return None
    ind=edt(seed,return_distances=False,return_indices=True)[:,pad:-pad,pad:-pad]
    j=idx[ind[0],ind[1]]
    rows=np.arange(a,b)[:,None]; cols=np.arange(NT)[None,:]
    dr=(rows-row[j])*DU
    dc=(cols-col[j]); dc=(dc+NT/2)%NT-NT/2; dc*=DT
    d=np.hypot(dr,dc)
    n=len(u); i0=np.maximum(j-8,0); i1=np.minimum(j+8,n-1)
    tx=(c.th[i1]-c.th[i0]); ty=u[i1]-u[i0]; nn=np.hypot(tx,ty)+1e-9; tx/=nn; ty/=nn
    nx,ny=-ty,tx
    flip=np.where(ny<0,-1,1); nx*=flip; ny*=flip          # normal pointing outward
    side=dc*nx+dr*ny
    return slice(a,b),d,side,j,(-dc,-dr),(tx,ty)

def fft_noise(rng,ang,lpar,lperp,band=True):
    """Anisotropic noise, periodic in azimuth; lpar/lperp in ln units; ang from the azimuth axis."""
    H,W=NU+64,NT
    ky=2*np.pi*np.fft.fftfreq(H,DU)[:,None]; kx=2*np.pi*np.fft.rfftfreq(W,DT)[None,:]
    kt=kx*np.cos(ang)+ky*np.sin(ang); kn=-kx*np.sin(ang)+ky*np.cos(ang)
    f=np.exp(-.5*((kt*lpar)**2+(kn*lperp)**2))
    if band: f*=1-np.exp(-.5*((kt*lpar*3)**2+(kn*lperp*3)**2))
    x=np.fft.irfft2(np.fft.rfft2(rng.standard_normal((H,W)).astype(np.float32))*f,s=(H,W))[32:-32]
    return (x/(x.std()+1e-9)).astype(np.float32)

def web(rng,chir,p,scale,stretch):
    """Sheared Worley walls: 1 on a wall, 0 inside a cell."""
    u=U[:,None]*np.ones((1,NT)); th=np.ones((NU,1))*TH[None,:]
    wu=fft_noise(rng,0,.25,.25,False); wt=fft_noise(rng,0,.25,.25,False)
    q=th-chir*u/np.tan(np.radians(max(p,12)))+wt*scale*.5
    v=(u+wu*scale*.35)*stretch
    period=2*np.pi
    n=int(period*(-UMIN+.6)*stretch/scale**2)+8
    pts=np.stack([rng.uniform(0,period,n), rng.uniform((UMIN-.3)*stretch,.3*stretch,n)],1)
    pts=np.concatenate([pts,pts-[period,0],pts+[period,0]])
    t=cKDTree(pts,balanced_tree=False,compact_nodes=False)
    d,_=t.query(np.stack([(q%period).ravel(),v.ravel()],1),k=2,workers=1)
    return np.exp(-((d[:,1]-d[:,0])/(.22*scale))**2).reshape(NU,NT).astype(np.float32)

def bubbles(rng,I,env):
    for _ in range(int(rng.integers(15,160))):
        ct=rng.integers(NT); cu=rng.integers(NU)
        rad=np.exp(rng.normal(np.log(4.5),.6)); rad=min(rad,28)
        e=rng.uniform(.6,1.6); h=int(rad*1.6)+2; w=int(rad*e*1.6)+2
        ys=np.arange(max(cu-h,0),min(cu+h+1,NU)); xs=np.arange(ct-w,ct+w+1)
        yy=(ys-cu)[:,None]/rad; xx=(xs-ct)[None,:]/(rad*e)
        q=np.sqrt(xx*xx+yy*yy)
        dip=rng.uniform(.3,.95); rim=rng.uniform(0,1.2)
        f=(1-dip*np.clip((1.05-q)/.35,0,1))*(1+rim*np.exp(-((q-1.1)/.18)**2))
        I[np.ix_(ys,xs%NT)]*=f
    return I

def coverage(rng):
    cov=np.ones((NU,NT),bool)
    kind=rng.random()
    if kind<.4: pass
    elif kind<.8:          # union of rotated rectangles = JWST-like mosaic
        cov[:]=False
        a=rng.uniform(0,np.pi); c,s=np.cos(a),np.sin(a)
        P=X*c+Y*s; Q=-X*s+Y*c
        for i in range(int(rng.integers(1,4))):
            cx,cy=(0,0) if i==0 else rng.uniform(-.4,.4,2)
            cov|=(np.abs(P-cx)<rng.uniform(.35,1.1))&(np.abs(Q-cy)<rng.uniform(.3,1.0))
    else:                  # one straight edge or two
        for _ in range(int(rng.integers(1,3))):
            a=rng.uniform(0,2*np.pi); cov&=(X*np.cos(a)+Y*np.sin(a))<rng.uniform(.45,1.0)
    for _ in range(int(rng.integers(0,5)) if rng.random()<.5 else 0):
        x0,y0=rng.uniform(-.9,.9,2); cov&=np.hypot(X-x0,Y-y0)>rng.uniform(.015,.07)
    return cov

def _runs(on,value,shortest):
    """Flip interior runs (value False) or any run (value True) shorter than `shortest` samples."""
    edge=np.flatnonzero(np.diff(on.astype(np.int8)))+1
    a=np.concatenate([[0],edge]); b=np.concatenate([edge,[len(on)]])
    out=on.copy()
    for i,j in zip(a,b):
        if on[i]==value and j-i<shortest and (value or (i>0 and j<len(on))): out[i:j]=not value
    return out

def make(seed,kind=None):
    rng=np.random.default_rng(seed)
    if kind is None: kind=str(rng.choice(KINDS,p=[.65,.11,.07,.06,.11]))
    if kind=='spiral': curves,chir,p0,meta=layout(rng); meta['type']=kind
    else: curves,chir,p0,meta=special_layout(rng,kind)
    s0=kind=='lenticular'; web_=kind=='web'; irr=kind in ('irregular','magellanic')
    mode=rng.choice(['dust','photo','dark'],p=[.3,.7,0] if s0 else [.55,.45,0] if irr else [.62,.28,.10])
    rast=[raster(c) for c in curves]
    env=np.zeros((NU,NT),np.float32); lane=np.zeros((NU,NT),np.float32)
    contrast=np.exp(rng.uniform(np.log(1.0),np.log(9)))
    if mode=='photo': contrast=np.exp(rng.uniform(np.log(.5),np.log(3.5)))
    offs=rng.uniform(.15,.45)
    for c,ra in zip(curves,rast):
        if ra is None: continue
        sl,d,side,j,off,tan=ra
        r=np.exp(c.u[j]); wl=c.w[j]/r
        asym=c.asym
        sig=np.where(side<0,2*asym/(1+asym),2/(1+asym))
        sd=np.where(np.abs(side)>0.6*d,d,d)     # ends stay round
        prof=np.exp(-F4*(sd/(wl*sig))**2)*c.amp[j]
        env[sl]=np.maximum(env[sl],prof)
        if mode=='photo':
            lane[sl]=np.maximum(lane[sl],np.exp(-F4*((side+offs*wl)/(wl*.3))**2)*(d<wl*1.5)*np.minimum(c.amp[j],1))
    # ---- appearance
    u=U[:,None]*np.ones((1,NT)); r=np.exp(u)
    pt=max(p0,8)
    tang=chir*np.radians(pt)+rng.normal(0,.15)
    n1=fft_noise(rng,tang,rng.uniform(.15,.7),rng.uniform(.025,.07))
    n2=fft_noise(rng,rng.uniform(0,np.pi),rng.uniform(.02,.08),rng.uniform(.02,.06))
    n3=fft_noise(rng,0,rng.uniform(.2,.5),rng.uniform(.2,.5),False)
    k1,k2,k3=rng.uniform(0,.6),rng.uniform(0,.5),rng.uniform(0,.4)
    tex=k1*n1+k2*n2+k3*n3
    wb=None
    if rng.random()<.75:
        wb=web(rng,chir,pt+rng.uniform(-5,20),rng.uniform(.14,.42),rng.uniform(1.0,3.5))
        tex=tex+rng.uniform(.3,1.8)*(wb-wb.mean())
    if BANK is not None and rng.random()<.6:
        b=BANK[rng.integers(len(BANK))]
        b=np.roll(b,rng.integers(NT),1)
        if rng.random()<.5: b=b[:,::-1]
        b=np.roll(b,rng.integers(-25,26),0)
        tex=tex*rng.uniform(.2,1)+rng.uniform(.4,1.1)*b
    tex=tex*rng.uniform(.5,1.25)
    if mode=='photo': tex*=rng.uniform(.1,.55)
    floor=rng.uniform(.25,1.0)
    if s0: tex*=rng.uniform(0,.18); wb=None
    if irr: tex*=rng.uniform(.6,1.2)
    if web_:    # filament webs that hold no arm: crossing families, sheared cells, mottling
        tex=tex*rng.uniform(.5,1.2)+rng.uniform(0,.8)*fft_noise(rng,chir*np.radians(rng.uniform(5,45)),rng.uniform(.15,.5),rng.uniform(.02,.05))
        tex=tex+rng.uniform(0,.6)*fft_noise(rng,0,rng.uniform(.06,.2),rng.uniform(.06,.2),False)
    A=contrast*env
    # arms are often a denser net rather than a smooth band
    netmix=rng.uniform(0,1) if mode!='photo' else rng.uniform(0,.4)
    if wb is not None: A=A*((1-netmix)+netmix*np.clip(wb*1.8+.25*np.clip(n2,0,3),0,2))
    clump=np.exp(rng.uniform(0,.8)*fft_noise(rng,tang,rng.uniform(.04,.12),rng.uniform(.03,.08)))
    A=A*clump
    I=(floor+A.astype(np.float32))*np.exp(tex)
    # inter-arm filaments that are not arms
    if not s0 and rng.random()<(.95 if web_ else .6):
        for _ in range(int(rng.integers(60,300) if web_ else rng.integers(5,60 if rng.random()<.8 else 140))):
            th,uu=walk(rng,rng.uniform(0,6.28),np.log(rng.uniform(.07,1.0)),chir,rng.normal(pt,14),np.log(1.1),rng.uniform(.08,1.3 if web_ else .5),event=False,wob=1.5)
            if len(uu)<8: continue
            ci=((th%(2*np.pi))/DT).astype(int)%NT; ri=((uu-UMIN)/DU).astype(int)
            ok=(ri>=1)&(ri<NU-2)
            amp=rng.uniform(.3,2.5)*(floor+.3*contrast)
            for dy,f in ((-1,.5),(0,1),(1,.5)): I[ri[ok]+dy,ci[ok]]+=amp*f
    if not s0 and rng.random()<(.9 if irr else .65): I=bubbles(rng,I,env)
    if not s0 and mode=='dust' and rng.random()<.65:      # porous gas: dark holes between filaments, fewer inside arms
        q=(wb-wb.mean())/(wb.std()+1e-6) if wb is not None else n2
        q=rng.uniform(.3,1)*q+rng.uniform(.3,1)*n1+rng.uniform(0,.8)*n2
        q=q/q.std()+rng.uniform(.8,2.6)*np.minimum(env,1)
        m0=rng.uniform(.03,.25); I=I*(m0+(1-m0)/(1+np.exp(-np.clip((q-rng.uniform(-.4,1.0))*rng.uniform(2,6),-30,30))))
    if not s0 and mode!='dark' and rng.random()<.6:        # star-forming knots, mostly on the arms
        p=((env*contrast)**2+rng.uniform(.03,.6)).ravel().astype(float); p/=p.sum()
        kn=np.zeros(NU*NT,np.float32)
        ix=rng.choice(NU*NT,int(rng.integers(30,300)),p=p)
        np.add.at(kn,ix,np.exp(rng.normal(0,.8,len(ix))).astype(np.float32))
        kn=G(kn.reshape(NU,NT),rng.uniform(.6,1.8),mode=('nearest','wrap'))
        I=I+kn*(floor+.4*contrast)*rng.uniform(1,6)
    hs=rng.uniform(.25,.8)
    disc=np.exp(-r/hs)*np.clip((rng.uniform(.95,1.3)-r)/rng.uniform(.1,.4),0.05,1)
    I=I*disc
    if mode=='dark':
        I=disc*(1+rng.uniform(0,.3)*n3*.3)*np.exp(-rng.uniform(.25,.8)*np.clip((floor*.3+A)*np.exp(tex*.7),0,6))
    if mode=='photo':
        smooth=disc*np.exp(.08*n3)
        I=I+smooth*rng.uniform(.2,2.0)
        I*=np.exp(-rng.uniform(0,1.0)*lane*np.exp(.5*n2))
    med=float(np.median(I))
    if irr:     # lopsided outline, then clumps
        ox_,oy_=rng.uniform(-.25,.25,2)
        I=I*np.exp(rng.uniform(.2,.9)*fft_noise(rng,0,.5,.5,False))*np.exp(-(np.hypot(X-ox_,Y-oy_)/rng.uniform(.4,1.0))**2)+.03*med*disc
        I=scatter_clumps(rng,I,chir,med*rng.uniform(.5,3) if kind=='irregular' else med*rng.uniform(.3,1.5))
        if kind=='magellanic' and curves:      # the one arm stays the brightest structure along its path
            I=I*(1+rng.uniform(2,6)*env*np.exp(.4*n2))+med*rng.uniform(.6,2.5)*env*np.exp(.5*n1)
    if s0:      # lens, ring, small sharp dust disc: structure that is not an arm
        if rng.random()<.4: I=I*(1+rng.uniform(.3,1.5)/(1+np.exp((r-rng.uniform(.25,.65))/rng.uniform(.01,.05))))
        if rng.random()<.4:
            a_=rng.uniform(0,3.14); q_=rng.uniform(.75,1)
            Rr=np.hypot(X*np.cos(a_)+Y*np.sin(a_),(-X*np.sin(a_)+Y*np.cos(a_))/q_)
            I=I*(1+rng.uniform(.3,3)*np.exp(-((Rr-rng.uniform(.25,.8))/rng.uniform(.02,.09))**2))
        if rng.random()<.4:
            a_=rng.uniform(0,3.14); q_=rng.uniform(.35,1)
            Rr=np.hypot(X*np.cos(a_)+Y*np.sin(a_),(-X*np.sin(a_)+Y*np.cos(a_))/q_)
            rd=rng.uniform(.06,.3)
            lanes=np.exp(-((Rr-rd)/(rd*rng.uniform(.08,.3)))**2)*np.exp(.4*n2)
            if mode=='dust': I=I+med*rng.uniform(3,25)*(lanes+.3*(Rr<rd))*np.exp(.5*n1)
            else: I=I*np.exp(-rng.uniform(.4,1.8)*lanes)
    # bulge, bar, companion
    if rng.random()<(1.0 if s0 else .1 if irr else .75):
        rb=rng.uniform(.04,.35 if s0 else .22); q=rng.uniform(.3 if s0 else .55,1); a=rng.uniform(0,3.14)
        P=X*np.cos(a)+Y*np.sin(a); Q=-X*np.sin(a)+Y*np.cos(a)
        I=I+med*np.exp(rng.uniform(np.log(1),np.log(40)))*np.exp(-(np.hypot(P,Q/q)/rb)**rng.uniform(.8,2))
    if meta['bar']:
        a,rl=meta['bar']; bx,by=meta.get('bc',(0,0))
        P=(X-bx)*np.cos(a)+(Y-by)*np.sin(a); Q=-(X-bx)*np.sin(a)+(Y-by)*np.cos(a)
        bar=np.exp(-((P/(rl*.95))**4)-(Q/(rl*rng.uniform(.12,.3)))**2)
        loc=np.interp(rl,np.exp(U),np.median(I,1))
        I=I+loc*rng.uniform(.3,5)*bar*np.exp(.3*n2)
    if rng.random()<.06:
        x0,y0=rng.uniform(-1,1,2)
        I=I+med*rng.uniform(2,20)*np.exp(-np.hypot(X-x0,Y-y0)/rng.uniform(.04,.15))
    # blur: fixed in disc units, so wider in cells near the centre
    bl=rng.uniform(0,.018) if mode!='photo' else rng.uniform(.002,.02)
    if bl>.004:
        levels=[I]+[G(I,s,mode=('nearest','wrap')) for s in (1,2,4)]
        sc=np.clip(bl/r/DU,0,3.999)
        lv=np.where(sc<1,sc,np.where(sc<2,sc,2+(sc-2)/2))
        lo=np.minimum(lv.astype(int),2); f=lv-lo
        st=np.stack(levels)
        I=np.take_along_axis(st,lo[None],0)[0]*(1-f)+np.take_along_axis(st,lo[None]+1,0)[0]*f
    clean=I.copy()
    # stars
    for _ in range(int(rng.integers(0,60))):
        su=rng.uniform(np.log(.12),0); st=rng.integers(NT); rs=np.exp(su)
        sg=max(rng.uniform(.002,.012)/rs/DU,.6); h=int(3*sg)+1; cu=int((su-UMIN)/DU)
        ys=np.arange(max(cu-h,0),min(cu+h+1,NU)); xs=np.arange(st-h,st+h+1)
        g=np.exp(-(((ys-cu)[:,None])**2+((xs-st)[None,:])**2)/(2*sg*sg))
        I[np.ix_(ys,xs%NT)]+=med*np.exp(rng.uniform(np.log(.5),np.log(15)))*g
    gn=rng.uniform(0,.06) if mode=='photo' else rng.uniform(0,.3)*rng.random()
    I=I*np.maximum(0,1+gn*rng.standard_normal(I.shape))+rng.uniform(0,.03)*rng.random()*med*rng.standard_normal(I.shape)
    I=np.maximum(I,0)
    if rng.random()<.6: I=I**np.exp(rng.uniform(np.log(.45),np.log(1.4)))   # display stretch of photos
    if rng.random()<.35: I=np.minimum(I,np.percentile(I,rng.uniform(96,99.5)))
    cov=coverage(rng)
    # an arm is truth only where the picture shows it: crest against both flanks, on the noise-free light
    Ls=G(np.log(clean+1e-3*np.median(clean)+1e-9),3,mode=('nearest','wrap'))
    if mode=='dark': Ls=-Ls
    for c_ in curves:
        du_=np.gradient(c_.u); dt_=np.gradient(c_.th); nn=np.hypot(du_,dt_)+1e-12
        nx,ny=-du_/nn,dt_/nn
        off_=np.maximum(1.1*c_.w/np.exp(c_.u),.07)
        def samp(k):
            row=(c_.u+k*off_*ny-UMIN)/DU-.5; col=((c_.th+k*off_*nx)%(2*np.pi))/DT-.5
            ri=np.clip(np.round(row).astype(int),0,NU-1); ci=np.round(col).astype(int)%NT
            return Ls[ri,ci]
        v=samp(0)-.5*(samp(1)+samp(-1))
        v=G1(v,40,mode='nearest')
        # runs: bridge dips shorter than .5 ln units, drop visible stubs shorter than .3
        on=v>.1
        on=_runs(_runs(on,False,80),True,50)
        c_.vis=np.where(on,1.0,np.clip(v,0,.09))
    # truth fields
    best=np.full((NU,NT),9.0,np.float32); bests=best.copy()
    T={k:np.zeros((NU,NT),np.float32) for k in ('ox','oy','lw','c2','s2','so_x','so_y','slw','sc2','ss2')}
    Harm=np.zeros((NU,NT),np.float32); Hsp=Harm.copy()
    Iarm=np.zeros((NU,NT),bool); Isp=Iarm.copy()
    for c,ra in zip(curves,rast):
        if ra is None: continue
        sl,d,side,j,off,tan=ra
        wl=c.w[j]/np.exp(c.u[j])
        vis=(c.amp[j]>.38)&(c.vis[j]>.5)
        sigma=np.maximum(.2*wl,1.8*DU)
        h=np.exp(-.5*(d/sigma)**2)
        arm=c.kind=='arm'
        Hm,bm,pre=(Harm,best,'') if arm else (Hsp,bests,'s')
        Hm[sl]=np.maximum(Hm[sl],np.where(vis,h,0))
        Ig=(Iarm if arm else Isp)
        Ig[sl]|=(~vis)&(d<.6*wl)&(c.amp[j]>.2)&(c.vis[j]>.02)
        upd=(d<bm[sl])&vis
        for k,val in ((pre+('o_x' if pre else 'ox'),off[0]),(pre+('o_y' if pre else 'oy'),off[1]),(pre+'lw',np.log(wl)),
                      (pre+'c2',tan[0]**2-tan[1]**2),(pre+'s2',2*tan[0]*tan[1])):
            T[k][sl]=np.where(upd,val,T[k][sl])
        bm[sl]=np.where(upd,d,bm[sl])
    f=features(I,cov)
    if mode=='dark': f=-f
    # ---- head targets at half resolution (cell centre = 2i+.5)
    def half(a): return .25*(a[0::2,0::2]+a[1::2,0::2]+a[0::2,1::2]+a[1::2,1::2])
    def pick(a): return a[0::2,0::2]
    ha=np.maximum.reduce([Harm[0::2,0::2],Harm[1::2,0::2],Harm[0::2,1::2],Harm[1::2,1::2]])
    hs_=np.maximum.reduce([Hsp[0::2,0::2],Hsp[1::2,0::2],Hsp[0::2,1::2],Hsp[1::2,1::2]])
    use_s=(bests<best)
    d=np.where(use_s,bests,best)
    sel=lambda a,b:np.where(use_s,T[b],T[a])
    lw=sel('lw','slw')
    # offset measured from the half-res cell centre
    ox=pick(sel('ox','so_x'))-.5*DT; oy=pick(sel('oy','so_y'))-.5*DU
    w=pick(np.exp(lw)); dd=pick(d)
    reg=(dd<np.maximum(.45*w,3*DU))
    reg_t=np.stack([ox/(2*DT),oy/(2*DU),pick(lw),pick(sel('c2','sc2')),pick(sel('s2','ss2'))]).astype(np.float32)
    covh=half(cov.astype(np.float32))
    ig=(half((Iarm|Isp).astype(np.float32))>0)
    hm=np.stack([ha,hs_]).astype(np.float32)
    lossw=np.where(covh>.5,1.0,.15).astype(np.float32)
    lossw=np.where(ig&(np.maximum(ha,hs_)<.3),0,lossw).astype(np.float32)
    x=np.concatenate([f,cov[None].astype(np.float32)])
    info=dict(mode=str(mode),type=kind,curves=curves,n=sum(c.kind=='arm' for c in curves),linear=I,cov=cov)
    return x.astype(np.float32),hm,reg_t,(reg&(covh>.5)),lossw,info
