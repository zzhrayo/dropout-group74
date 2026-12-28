"""Group 74 follow-up. Compare 1,000 SGD updates with 100 epochs on UCI Digits."""
import argparse
import csv
from pathlib import Path
import zipfile

import numpy as np


RATES = (0.0, 0.2, 0.5, 0.8)
SIZES = (150, 300, 1200, 3000)
SEEDS = range(5)


def load_digits(path):
    with zipfile.ZipFile(path) as data:
        def read(ext, count):
            with data.open("optdigits." + ext) as f:
                a = np.loadtxt(f, delimiter=",")
            if a.shape != (count, 65):
                raise ValueError(f"Unexpected dimensions for {ext}: {a.shape}")
            return a[:, :64] / 16, a[:, 64].astype(int)
        return read("tra", 3823), read("tes", 1797)


def compare(training, test, n, p, seed):
    """Follow the group's train.py. Save two checkpoints on the same trajectory."""
    X, Y = training
    T, U = test
    rng = np.random.default_rng(seed)
    mask = np.random.default_rng(100 + seed)
    ids = np.concatenate([rng.choice(np.where(Y == i)[0], n // 10, False)
                          for i in range(10)])
    w = rng.normal(size=(64, 128)) * (2 / 64) ** .5
    v = rng.normal(size=(128, 10)) / 8
    b = np.zeros(128)
    c = np.zeros(10)
    targets = np.eye(10)

    def acc(x, y):
        pred = (np.maximum(x @ w + b, 0) @ v + c).argmax(1)
        return round(100 * (pred == y).mean(), 3)

    checkpoints = (30000 // n, 100)
    records = {}
    for epoch in range(1, max(checkpoints) + 1):
        for i in rng.permutation(ids).reshape(-1, 30):
            x = X[i]
            h = np.maximum(x @ w + b, 0)
            m = (mask.random(h.shape) >= p) / (1 - p)
            z = (h * m) @ v + c
            a = np.exp(z - z.max(1, keepdims=True))
            g = (a / a.sum(1, keepdims=True) - targets[Y[i]]) / 30
            d = (g @ v.T) * m * (h > 0)
            v -= .1 * ((h * m).T @ g)
            w -= .1 * (x.T @ d)
            b -= .1 * d.sum(0)
            c -= .1 * g.sum(0)
        if epoch in checkpoints:
            records[epoch] = (acc(X[ids], Y[ids]), acc(T, U))
    return records[checkpoints[0]], records[100]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="UCI Digits ZIP archive")
    parser.add_argument("--output", type=Path, default=Path("budget_comparison.csv"))
    args = parser.parse_args()
    training, test = load_digits(args.archive)
    with args.output.open("w", encoding="utf-8", newline="") as f:
        out = csv.writer(f)
        out.writerow(["images", "drop_rate", "seed", "epochs_at_1000_updates",
                      "train_pct_at_1000_updates", "test_pct_at_1000_updates",
                      "updates_at_100_epochs", "train_pct_at_100_epochs",
                      "test_pct_at_100_epochs", "gain_pp_at_1000_updates",
                      "gain_pp_at_100_epochs"])
        for n in SIZES:
            for p in RATES:
                scores = np.array([compare(training, test, n, p, s) for s in SEEDS])
                if p == 0:
                    baseline = scores[:, :, 1].copy()
                gains = scores[:, :, 1] - baseline
                for s in SEEDS:
                    out.writerow([n, p, s, 30000 // n, *scores[s, 0], 100 * n // 30,
                                  *scores[s, 1], *np.round(gains[s], 3)])
                f.flush()
                print(n, p, "mean test", scores[:, :, 1].mean(0).round(4),
                      "mean gain", gains.mean(0).round(4), "wins", (gains > 0).sum(0),
                      flush=True)


if __name__ == "__main__":
    main()
