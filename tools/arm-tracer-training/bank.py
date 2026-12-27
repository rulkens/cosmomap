"""usage: bank.py <galaxy-dust dir> <out bank.npy> -- high-passed real texture from the tuning maps:
arm-scale light is removed, filaments and bubbles stay. Held-out galaxies are skipped."""
import json, os, sys
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from grid import *

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def load_map(folder):
    """A dust database column map -> (brightness, seen) on the network grid."""
    d=f'{folder}/derived/'
    meta=json.load(open(d+'column.json'))
    az,rg,r0,r1=meta.get('az',1536),meta.get('rings',512),meta.get('rMin',.02),meta.get('rMax',1.0)
    m=np.fromfile(d+'column.f32','<f4').reshape(rg,az).astype(float)
    c=np.fromfile(d+'coverage.u8','u1').reshape(rg,az).astype(float)
    sub=3
    u=UMIN+(np.arange(NU*sub)+.5)*DU/sub
    ring=(u-np.log(r0))/np.log(r1/r0)*rg-.5
    col=(np.arange(NT*4)+.5)/(NT*4)*az-.5
    co=np.array(np.meshgrid(ring,col,indexing='ij'))
    V=map_coordinates(m*c,co,order=1,mode='grid-wrap'); C=map_coordinates(c,co,order=1,mode='grid-wrap')
    V=V.reshape(NU,sub,NT,4).sum((1,3)); C=C.reshape(NU,sub,NT,4).sum((1,3))
    cov=C>.5*sub*4
    return np.where(cov,V/np.maximum(C,1e-6),0), cov


if __name__ == '__main__':
    dust, target = sys.argv[1], sys.argv[2]
    out = []
    for e in json.load(open(f'{ROOT}/data/seeds/galaxy_dust.seed.json')):
        if e['heldOut'] or e['id'] == 'owner-milky-way' or not os.path.exists(f"{dust}/{e['id']}/derived/column.f32"):
            continue
        v, c = load_map(f"{dust}/{e['id']}")
        a = features(v, c)[1]*1.5
        w = gaussian_filter(c.astype(float), (6, 6), mode=('nearest', 'wrap'))
        low = gaussian_filter(a*c, (6, 6), mode=('nearest', 'wrap'))/np.maximum(w, 1e-3)
        h = np.where(c, a-low, 0)
        h /= h[c].std()
        out.append(np.clip(h, -4, 4).astype(np.float32))
    np.save(target, np.stack(out))
    print(len(out), 'maps')
