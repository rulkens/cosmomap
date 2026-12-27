"""Fit the tracer's node model on dumpNodeFeatures.ts output; writes nodeModel.json.
usage: fitNodeModel.py <dump dir> [out json]. Prints the loss on galaxies each fold never saw."""
import json
import sys
import zlib

import numpy as np
import torch

FEATURES, HIDDEN, CLIP = 24, 24, 5
RATE, EPOCHS, BATCH = 0.008, 20, 8192
OUT = 'tools/galaxy-renderer/src/matcher/structureTrace/judge/nodeModel.json'


def load(folder):
    items = json.load(open(f'{folder}/items.json'))
    per_set = {}
    for item in items:
        per_set[item['set']] = per_set.get(item['set'], 0) + 1
    rows, weights, folds = [], [], []
    for item in items:
        a = np.fromfile(f"{folder}/{item['id']}.f32", '<f4').reshape(-1, 2 + FEATURES)
        if not len(a):
            continue
        rows.append(a[:, 1:])
        weights.append(a[:, 0] / len(a) / per_set[item['set']])
        folds.append(np.full(len(a), zlib.crc32(item['group'].encode()) % 5))
    a = np.concatenate(rows)
    return np.nan_to_num(a[:, 1:]), a[:, 0], np.concatenate(weights), np.concatenate(folds)


def main():
    torch.manual_seed(0)
    x, y, w, fold = load(sys.argv[1])
    mean, sd = x.mean(0), x.std(0) + 1e-6
    inputs = torch.from_numpy(np.clip((x - mean) / sd, -CLIP, CLIP).astype(np.float32))
    labels = torch.from_numpy(y.astype(np.float32))
    weight = torch.from_numpy((w / w[w > 0].mean()).astype(np.float32))

    def train(use):
        model = torch.nn.Sequential(torch.nn.Linear(FEATURES, HIDDEN), torch.nn.Tanh(),
                                    torch.nn.Linear(HIDDEN, 1))
        index = torch.from_numpy(np.flatnonzero(use & (w > 0)))
        optimiser = torch.optim.AdamW(model.parameters(), RATE, weight_decay=0.01)
        schedule = torch.optim.lr_scheduler.CosineAnnealingLR(
            optimiser, EPOCHS * (len(index) // BATCH + 1))
        for _ in range(EPOCHS):
            for k in index[torch.randperm(len(index))].split(BATCH):
                optimiser.zero_grad()
                loss = torch.nn.functional.binary_cross_entropy_with_logits(
                    model(inputs[k])[:, 0], labels[k], reduction='none')
                (loss * weight[k]).mean().backward()
                optimiser.step()
                schedule.step()
        return model

    held = np.zeros(len(y))
    for f in range(5):
        model = train(fold != f)
        with torch.no_grad():
            held[fold == f] = torch.sigmoid(model(inputs[torch.from_numpy(fold == f)])[:, 0]).numpy()
    loss = -(w * (y * np.log(held + 1e-6) + (1 - y) * np.log(1 - held + 1e-6))).sum() / w.sum()
    print(f'nodes {len(y)}, on an arm {y.mean():.3f}, unseen-galaxy log loss {loss:.4f}')

    state = train(np.ones(len(y), bool)).state_dict()
    six = lambda v: [six(q) for q in v] if isinstance(v, list) else float(f'{v:.6g}')
    model = dict(mean=mean.tolist(), sd=sd.tolist(), hidden=state['0.weight'].tolist(),
                 hiddenBias=state['0.bias'].tolist(), output=state['2.weight'][0].tolist(),
                 outputBias=state['2.bias'][0].item())
    with open(sys.argv[2] if len(sys.argv) > 2 else OUT, 'w') as f:
        json.dump({k: six(v) for k, v in model.items()}, f)


if __name__ == '__main__':
    main()
