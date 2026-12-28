"""usage: exportWeights.py net.pt -- folded float16 weights and the parity fixture for the TypeScript net."""
import os, sys
import numpy as np, torch
from net import Net, Conv

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = f'{ROOT}/tools/galaxy-renderer/src/matcher/learnedTrace/weights/armNet.f16.bin'
FIXTURE = f'{ROOT}/tests/fixtures/armNet'


def folded(net):
    """(weight, bias) per convolution, batch norm folded in; module order is the TS order."""
    for m in net.modules():
        if isinstance(m, Conv):
            k = m.n.weight/torch.sqrt(m.n.running_var+m.n.eps)
            yield m.c.weight*k[:, None, None, None], m.n.bias-m.n.running_mean*k
    yield net.head.weight, net.head.bias


if __name__ == '__main__':
    net = Net()
    net.load_state_dict(torch.load(sys.argv[1], map_location='cpu'))
    net.eval()
    with torch.no_grad():
        layers = [(w.numpy().astype('<f2'), b.numpy().astype('<f2')) for w, b in folded(net)]
        with open(OUT, 'wb') as f:
            for w, b in layers:
                f.write(w.tobytes())
                f.write(b.tobytes())
        # the fixture compares the same float16 weights in both languages
        convs = [m for m in net.modules() if isinstance(m, Conv)]
        for m, (w, b) in zip(convs+[None], layers):
            if m is None:
                net.head.weight.copy_(torch.from_numpy(w.astype(np.float32)))
                net.head.bias.copy_(torch.from_numpy(b.astype(np.float32)))
            else:
                m.c.weight.copy_(torch.from_numpy(w.astype(np.float32)))
                m.n.weight.fill_(1)
                m.n.bias.copy_(torch.from_numpy(b.astype(np.float32)))
                m.n.running_mean.zero_()
                m.n.running_var.fill_(1-m.n.eps)
        x = torch.from_numpy(np.random.default_rng(1).normal(0, .7, (1, 4, 32, 48)).astype(np.float32))
        h0 = net.stem(x)
        h1 = net.d1(h0)
        h2 = net.d2(h1)
        h3 = net.d3(h2)
        from net import up
        g = net.r2(net.u2(torch.cat([h2, up(h3)], 1)))
        y = net.head(net.r1(net.u1(torch.cat([h1, up(g)], 1))))
    os.makedirs(FIXTURE, exist_ok=True)
    x[0].numpy().astype('<f4').tofile(f'{FIXTURE}/input.f32')
    y[0].numpy().astype('<f4').tofile(f'{FIXTURE}/output.f32')
    print(os.path.getsize(OUT), 'bytes,', tuple(y.shape))
