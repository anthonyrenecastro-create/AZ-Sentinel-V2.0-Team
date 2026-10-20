#!/usr/bin/env python3
"""HRM value benchmark (Phase 2 honesty pass).

Question (Abby, CHANGES.md): the drift score blends baseline_drift (65%) with
the HRM mesh score (35%). Does the HRM component actually improve detection
vs baseline_drift alone?

Method: for each seed, warm a fresh DriftEngine on stable windows (baseline),
then present LABELED windows — stable (label 0) and drifted (label 1: mean
shift, scale change, noise burst). Record the engine's own baseline_drift and
hrm_score per window and compare threshold-free detection quality (AUC) of:
  A) combined 0.65*baseline + 0.35*hrm  (production score)
  B) baseline_drift alone
  C) hrm_score alone

Run:  python3 scripts/hrm_benchmark.py
"""
import random
import sys

from phase_lock_core import DriftEngine


def auc(scores: list[float], labels: list[int]) -> float:
    """Rank-based AUC (Mann-Whitney)."""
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


def gen_windows(rng: random.Random):
    stable = [0.5 + rng.gauss(0, 0.03) for _ in range(48)]
    mean_shift = [(0.5 if k < 24 else 0.85) + rng.gauss(0, 0.03) for k in range(48)]
    scale = [0.5 + rng.gauss(0, 0.15) for _ in range(48)]
    noise = [0.5 + rng.gauss(0.25, 0.08) for _ in range(48)]
    return [stable, mean_shift, scale, noise], [0, 1, 1, 1]


def main() -> int:
    combined, base_only, hrm_only, labels = [], [], [], []
    for seed in range(11, 21):  # 10 independent engines
        engine = DriftEngine(18, 18, 10, seed)
        rng = random.Random(seed * 1000)
        # Warm-up: 10 stable windows to establish the baseline
        for _ in range(10):
            engine.stabilize([0.5 + rng.gauss(0, 0.03) for _ in range(48)], None)
        # Labeled trials: 8 rounds x (1 stable + 3 drift types)
        for _ in range(8):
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
