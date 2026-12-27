"""usage: train.py --bank bank.npy [--minutes N --tag name --resume ck.pt --lr x --real n --truth dir]
Writes <tag>.pt (averaged weights) and <tag>.raw.pt in the current directory. Apple GPU (mps)."""
import os, sys, time, argparse, queue, threading, multiprocessing as mp
import numpy as np

def pack(seed):
    import gen
    x, hm, reg, m, lw, _ = gen.make(seed)
    return (np.clip(x*60, -127, 127).astype(np.int8), np.clip(hm*255, 0, 255).astype(np.uint8),
            reg.astype(np.float16), m, (lw*100).astype(np.uint8), m)

def worker(k, q, stop, base):
    os.nice(5)
    seed = base + k
    while not stop.is_set():
        s = pack(seed); seed += 2
        while not stop.is_set():
            try: q.put(s, timeout=1); break
            except queue.Full: pass

def main():
    import torch, torch.nn.functional as F
    from net import Net
    ap = argparse.ArgumentParser(); ap.add_argument('--minutes', type=float, default=60); ap.add_argument('--tag', default='net')
    ap.add_argument('--batch', type=int, default=12); ap.add_argument('--resume', default=None); ap.add_argument('--lr', type=float, default=3e-3)
    ap.add_argument('--real', type=int, default=0)
    ap.add_argument('--bank', required=True); ap.add_argument('--truth', default=None, help='data/raw/galaxy-truth/truth')
    a = ap.parse_args()
    os.environ['ARM_BANK'] = os.path.abspath(a.bank)
    ctx = mp.get_context('spawn'); q = ctx.Queue(64); stop = ctx.Event()
    base = int(time.time()) % 100000 * 1000 + 10**6
    ws = [ctx.Process(target=worker, args=(k, q, stop, base), daemon=True) for k in range(2)]
    for w in ws: w.start()
    CAP = 10000; buf = []; made = [0]
    def drain():
        while not stop.is_set():
            try: s = q.get(timeout=1)
            except queue.Empty: continue
            if len(buf) < CAP: buf.append(s)
            else: buf[made[0] % CAP] = s
            made[0] += 1
    threading.Thread(target=drain, daemon=True).start()
    while len(buf) < 1500: time.sleep(5); print('filling', len(buf), flush=True)
    reals = []
    if a.real:
        import json, real
        for d in real.ids(a.truth):
            if json.load(open(d+'/meta.json'))['arcLength'] >= 1.0: reals.append(real.pack(d))
        print('real samples', len(reals), flush=True)
    dev = 'mps'; torch.manual_seed(1)
    net = Net().to(dev); ema = Net().to(dev)
    if a.resume: net.load_state_dict(torch.load(a.resume, map_location=dev))
    ema.load_state_dict(net.state_dict())
    print('weights', sum(p.numel() for p in net.parameters()), flush=True)
    opt = torch.optim.AdamW(net.parameters(), a.lr, weight_decay=.02)
    rng = np.random.default_rng(3); t0 = time.time(); it = 0; acc = np.zeros(5)
    while True:
        frac = (time.time() - t0) / (a.minutes*60)
        if frac >= 1: break
        for g in opt.param_groups: g['lr'] = a.lr * min(1, (it+1)/(300 if not a.real else 100)) * (.02 + .98*.5*(1+np.cos(np.pi*frac)))
        ids = rng.integers(0, len(buf), a.batch)
        batch = [buf[i] for i in ids[:a.batch - a.real]] + [reals[i] for i in rng.integers(0, len(reals), a.real)] if a.real else [buf[i] for i in ids]
        cols = [torch.from_numpy(np.stack([b[c] for b in batch])).to(dev) for c in range(6)]
        x = cols[0].float()/60; hm = cols[1].float()/255; reg = cols[2].float(); m = cols[3].float()[:, None]; lw = cols[4].float()[:, None]/100; wm = cols[5].float()[:, None]
        # augmentation: roll, mirror (swaps winding), radial shift, gain, noise
        roll = int(rng.integers(0, 192))
        x = x.roll(2*roll, -1); hm, reg, m, lw, wm = [t.roll(roll, -1) for t in (hm, reg, m, lw, wm)]
        if rng.random() < .5:
            x, hm, reg, m, lw, wm = [t.flip(-1) for t in (x, hm, reg, m, lw, wm)]
            reg = reg * torch.tensor([-1, 1, 1, 1, -1.], device=dev).view(1, 5, 1, 1)
        k = int(rng.integers(-14, 15))
        if k:
            x = x.roll(2*k, -2); hm, reg, m, lw, wm = [t.roll(k, -2) for t in (hm, reg, m, lw, wm)]
            for t, n in ((x, 2*abs(k)), (lw, abs(k)), (m, abs(k)), (hm, abs(k)), (wm, abs(k))):
                if k > 0: t[..., :n, :] = 0
                else: t[..., -n:, :] = 0
        cov = x[:, 2:3]
        gain = torch.exp(torch.randn(len(x), 1, 1, 1, device=dev)*.25)
        x = torch.cat([x[:, :2]*gain + torch.randn_like(x[:, :2])*float(rng.uniform(0, .06))*cov, cov], 1)
        out = net(x)
        logit = out[:, :2]
        bce = F.binary_cross_entropy_with_logits(logit, hm, reduction='none') * (1 + 3*hm) * lw
        p = torch.sigmoid(logit)
        lh = bce.sum() / lw.sum()
        dice = 1 - (2*(p[:, 0]*hm[:, 0]*lw[:, 0]).sum() + 20) / (((p[:, 0]**2 + hm[:, 0]**2)*lw[:, 0]).sum() + 20)
        n = m.sum() + 1
        lo = (F.smooth_l1_loss(out[:, 2:4], reg[:, :2], reduction='none', beta=.5)*m).sum()/n
        lwd = ((out[:, 4:5] - (reg[:, 2:3] + 2)).abs()*wm).sum()/(wm.sum() + 1)
        ld = ((out[:, 5:7] - reg[:, 3:5]).abs()*m).sum()/n
        loss = 10*lh + dice + .25*lo + 1.0*lwd + .5*ld
        opt.zero_grad(set_to_none=True); loss.backward()
        torch.nn.utils.clip_grad_norm_(net.parameters(), 2.0); opt.step()
        with torch.no_grad():
            d = min(.999 if not a.real else .995, it/(it+10))
            for e, v in zip(ema.state_dict().values(), net.state_dict().values()):
                if e.dtype.is_floating_point: e.lerp_(v, 1-d)
                else: e.copy_(v)
        it += 1
        if it % 25 == 0: acc += [lh.item(), dice.item(), lo.item(), lwd.item(), ld.item()]
        if it % 500 == 0:
            acc /= 20
            print('it %d min %.1f made %d heat %.4f dice %.3f off %.3f lw %.3f dir %.3f' % (it, (time.time()-t0)/60, made[0], *acc), flush=True); acc[:] = 0
            torch.save(ema.state_dict(), a.tag + '.pt'); torch.save(net.state_dict(), a.tag + '.raw.pt')
    torch.save(ema.state_dict(), a.tag + '.pt'); torch.save(net.state_dict(), a.tag + '.raw.pt')
    stop.set()
    for w in ws: w.join(5); w.terminate()
    print('done', it)

if __name__ == '__main__': main()
