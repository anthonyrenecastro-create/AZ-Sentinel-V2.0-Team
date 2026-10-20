# HRM value benchmark — measured 2026-10-19

**Question** (Abby, CHANGES.md "Still open"): the production drift score blends
`baseline_drift` (65%) with the HRM mesh score (35%). Does the HRM component
improve detection vs `baseline_drift` alone?

**Answer: no, not on these benchmarks.** On coarse drift both are perfect; on
subtle drift the blend is marginally *worse* than baseline alone, and HRM alone
is a much weaker detector. The 35% weight is currently **unproven and slightly
counterproductive on synthetic tests**. Changing the production weighting is a
product decision; this document records the measurement.

## Method

- Real `phase_lock_core` engine (maturin build), fresh engine per seed,
  10 stable warm-up windows to establish the baseline, then labeled windows.
- Metric: threshold-free AUC (Mann–Whitney). Script: `scripts/hrm_benchmark.py`.

## Benchmark 1 — coarse drift (10 seeds, 320 windows: mean shift / scale / noise burst)

| Detector | AUC |
|---|---|
| Combined 0.65·baseline + 0.35·hrm (production) | 1.0000 |
| baseline_drift alone | 1.0000 |
| hrm_score alone | 0.9885 |

HRM contribution: **+0.0000** (baseline saturates; no headroom).

## Benchmark 2 — subtle drift (5 seeds, 120 windows: bimodal / AR(1) autocorrelated / slow ramp)

| Detector | AUC |
|---|---|
| Combined (production) | 0.9667 |
| baseline_drift alone | 0.9681 |
| hrm_score alone | 0.7752 |

HRM contribution: **−0.0015** (blend slightly worse than baseline alone).

## Interpretation & limits

- These are synthetic metric windows, not real LLM/RAG telemetry. Real-world
  drift may have structure the mesh catches that these generators don't produce.
- The HRM mesh still produces the stabilized vector and the topology
  diagnostics; this benchmark concerns only its weight in the drift *score*.
- Recommendation (for the product owner): either re-weight toward baseline, or
  keep 35% explicitly as an unproven bet and re-run this benchmark against
  labeled production telemetry before claiming HRM improves detection.
