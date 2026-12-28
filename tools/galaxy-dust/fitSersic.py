"""
fitSersic.py: a Sersic bulge over an exponential disc, fitted to a surface brightness profile,
and the Sersic bulge as Gaussians. A Gaussian of projected sigma s is a 3D Gaussian of sigma s,
so the projected fit is also the body to draw.
"""

import numpy as np
from scipy import ndimage, optimize


def sersic(radius, re, n):
    """Intensity relative to the effective radius `re` (Ciotti & Bertin 1999 for b_n)."""
    b = 2 * n - 1 / 3 + 4 / (405 * n)
    return np.exp(-b * ((np.maximum(radius, 1e-9) / re) ** (1 / n) - 1))


def fit_sersic_disc(radius, intensity, psf, clipped=0.0, re_max=0.1):
    """
    A bulge over a disc: the exponential disc from the profile between 0.25 and 0.8, then the
    Sersic bulge from what stands on it inside 0.35, both blurred by a Gaussian PSF of sigma
    `psf`; `re_max` bounds the effective radius. Radii in disc radii; those inside `clipped` are left out, so a clipped core is
    extrapolated. Returns {re, n, bulge: I_e, h, disc: I_0}. In two steps because a joint fit
    calls a disc with a shallow or armed profile mostly bulge.
    """
    outer = (radius > 0.25) & (radius < 0.8) & (intensity > 0)
    slope, level = np.polyfit(radius[outer], np.log(intensity[outer]), 1)
    h = float(np.clip(-1 / min(slope, -1e-3), 0.15, 1.5))
    i0 = float(np.exp(np.median(np.log(intensity[outer]) + radius[outer] / h)))

    fine = np.linspace(0, 0.6, 3000)
    step = fine[1]
    use = (radius >= clipped) & (radius < 0.35) & (intensity > 0)

    def model(p):
        re, n, ie = np.exp(p)
        total = ie * sersic(fine, re, n) + i0 * np.exp(-fine / h)
        return np.interp(radius, fine, ndimage.gaussian_filter1d(total, psf / step, mode="reflect"))

    start = np.log([0.04, 1.5, max(float(np.interp(0.04, radius, intensity)) - i0, 1e-3 * i0)])
    low = np.log([psf, 0.7, 1e-6 * i0])
    high = np.log([re_max, 4.0, 1e6 * i0])
    fit = optimize.least_squares(
        lambda p: np.log(model(p)[use] / intensity[use]),
        np.clip(start, low, high),
        bounds=(low, high),
        loss="soft_l1",
        f_scale=0.15,
    )
    re, n, ie = (float(v) for v in np.exp(fit.x))
    return {"re": re, "n": n, "bulge": ie, "h": h, "disc": i0}


def sersic_gaussians(n, count=6):
    """(sigma / r_e, share of the light) of `count` Gaussians whose sum projects to Sersic `n`."""
    radius = np.geomspace(0.02, 6, 160)
    target = sersic(radius, 1, n)
    sigma = np.geomspace(0.05 * max(1.5 / n, 0.4), 3.2, count)
    basis = np.exp(-0.5 * (radius[:, None] / sigma) ** 2) / (2 * np.pi * sigma**2)
    # Relative residuals, weighted by the light an annulus holds.
    weight = np.sqrt(radius**2 * target) / target
    flux, _ = optimize.nnls(basis * weight[:, None], target * weight)
    keep = flux > 0
    return [(float(s), float(f)) for s, f in zip(sigma[keep], flux[keep] / flux.sum())]
