"""Log-polar grid and input features; learnedTrace/grid/armNetInput.ts must agree."""
import numpy as np
from scipy.ndimage import gaussian_filter1d
NT, NU = 384, 192                      # azimuths, ln-radius rows
RMIN = 0.04
UMIN = np.log(RMIN); DU = -UMIN / NU; DT = 2*np.pi / NT
U = UMIN + (np.arange(NU)+.5)*DU       # ln r of row centres (row 0 innermost)
TH = (np.arange(NT)+.5)*DT             # atan2(y,x), y down
RR = np.exp(U)[:, None]*np.ones((1, NT))
X = RR*np.cos(TH)[None, :]; Y = RR*np.sin(TH)[None, :]

def features(v, cov):
    """v: (NU,NT) linear brightness, cov: bool. -> (2,NU,NT) float32 contrast channels."""
    w = np.where(cov, v, np.nan)
    n = cov.sum(1)
    med = np.zeros(NU)
    ok = n >= 16
    med[ok] = np.nanmedian(w[ok], 1)
    idx = np.arange(NU)
    med = np.interp(idx, idx[ok], med[ok]) if ok.any() else np.ones(NU)
    med = gaussian_filter1d(med, 3, mode='nearest')
    med = np.maximum(med, 1e-3*max(float(med.max()), 1e-9))[:, None]
    a = np.log((np.maximum(v, 0) + .1*med)/(1.1*med))
    a = np.where(cov, a, 0)
    sd = np.sqrt((a*a).sum()/max(cov.sum(), 1)) + 1e-3
    return np.stack([np.clip(a/sd, -4, 4)/2, np.where(cov, np.clip(a, -3, 3)/1.5, 0)]).astype(np.float32)
