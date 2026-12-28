"""Plain conv U-Net: 3x3 convs (periodic in azimuth), strided down, bilinear up. Output at half resolution."""
import torch, torch.nn as nn, torch.nn.functional as F
import numpy as np
from grid import NU, NT, U, UMIN

class Conv(nn.Module):
    def __init__(s, i, o, stride=1, dil=1):
        super().__init__()
        s.c = nn.Conv2d(i, o, 3, stride, 0, dil, bias=False); s.n = nn.BatchNorm2d(o); s.d = dil
    def forward(s, x):
        d = s.d
        x = F.pad(x, (d, d, 0, 0), mode='circular'); x = F.pad(x, (0, 0, d, d), mode='replicate')
        return F.silu(s.n(s.c(x)))

class Res(nn.Module):
    def __init__(s, w, dil=1):
        super().__init__(); s.a = Conv(w, w, dil=dil)
    def forward(s, x): return x + s.a(x)

def up(x): 
    x = F.pad(x, (1, 1, 0, 0), mode='circular')
    return F.interpolate(x, scale_factor=2, mode='bilinear', align_corners=False)[..., 2:-2]

class Net(nn.Module):
    def __init__(s, w=(12, 24, 40, 56)):
        super().__init__()
        a, b, c, d = w
        s.stem = Conv(4, a)
        s.d1 = nn.Sequential(Conv(a, b, 2), Res(b))
        s.d2 = nn.Sequential(Conv(b, c, 2), Res(c), Res(c))
        s.d3 = nn.Sequential(Conv(c, d, 2), Res(d), Res(d, 2), Res(d, 4), Res(d, 2))
        s.u2 = Conv(c + d, c); s.r2 = Res(c, 2)
        s.u1 = Conv(b + c, b + 8); s.r1 = Res(b + 8)
        s.head = nn.Conv2d(b + 8, 7, 1)
        with torch.no_grad(): s.head.bias[:2] = -3
        s.register_buffer('lnr', torch.from_numpy((U / -UMIN * 2 + 1).astype(np.float32))[None, None, :, None], persistent=False)
    def forward(s, x):
        x = torch.cat([x, s.lnr.expand(len(x), 1, -1, x.shape[-1])], 1)
        h0 = s.stem(x); h1 = s.d1(h0); h2 = s.d2(h1); h3 = s.d3(h2)
        g = s.r2(s.u2(torch.cat([h2, up(h3)], 1)))
        g = s.r1(s.u1(torch.cat([h1, up(g)], 1)))
        return s.head(g)
