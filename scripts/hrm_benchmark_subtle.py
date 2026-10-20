#!/usr/bin/env python3
"""HRM value benchmark 2 — subtle drift (Phase 2 protocol).

5 seeds, 120 windows. Drift types that keep mean/std roughly stable:
  bimodal: mixture of two close modes
  AR(1): autocorrelated stream (same marginal mean/std as stable)
  slow ramp: gradual linear drift across the window

Compares combined vs baseline_drift alone vs hrm_score alone (AUC).
"""
import random
import sys

from phase_lock_core import DriftEngine


def auc(scores, labels):
    pos = [s for s, y in zip(scores, labels) if y == 1]
    neg = [s for s, y in zip(scores, labels) if y == 0]
    wins = ties = 0
    for p in pos:
        for n in neg:
            if p > n:
                wins += 1
            elif p == n:
                ties += 1
    return (wins + 0.5 * ties) / (len(pos) * len(neg))


def gen_windows(rng):
    stable = [0.5 + rng.gauss(0, 0.03) for _ in range(48)]
    # bimodal: two close modes, same mean as stable
    bimodal = [
        (0.47 if rng.random() < 0.5 else 0.53) + rng.gauss(0, 0.015) for _ in range(48)
    ]
    # AR(1): autocorrelated, same marginal mean/std
    ar1, x = [], 0.5
    for _ in range(48):
        x = 0.5 + 0.7 * (x - 0.5) + rng.gauss(0, 0.0214)
        ar1.append(x)
    # slow ramp: gradual drift across the window
    ramp = [0.5 + 0.0015 * k + rng.gauss(0, 0.02) for k in range(48)]
    return [stable, bimodal, ar1, ramp], [0, 1, 1, 1]


def main():
    combined, base_only, hrm_only, labels = [], [], [], []
    for seed in range(31, 36):  # 5 independent engines
        engine = DriftEngine(18, 18, 10, seed)
        rng = random.Random(seed * 1000)
        for _ in range(10):
            engine.stabilize([0.5 + rng.gauss(0, 0.03) for _ in range(48)], None)
        for _ in range(6):  # 6 rounds x 4 = 24 windows per seed -> 120 total
            windows, ys = gen_windows(rng)
            for w, y in zip(windows, ys):
                out = engine.stabilize(w, None)
                b = float(out["baseline_drift"])
                h = float(out["hrm_score"])
                base_only.append(b)
                hrm_only.append(h)
                combined.append(0.65 * b + 0.35 * h)
                labels.append(y)

    n_pos = sum(labels)
    n_neg = len(labels) - n_pos
    print(f"Labeled windows: {len(labels)} ({n_pos} drift, {n_neg} stable)")
    print(f"AUC combined (0.65*baseline + 0.35*hrm): {auc(combined, labels):.4f}")
    print(f"AUC baseline_drift alone:                 {auc(base_only, labels):.4f}")
    print(f"AUC hrm_score alone:                      {auc(hrm_only, labels):.4f}")
    delta = auc(combined, labels) - auc(base_only, labels)
    print(f"HRM contribution (combined - baseline):   {delta:+.4f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
