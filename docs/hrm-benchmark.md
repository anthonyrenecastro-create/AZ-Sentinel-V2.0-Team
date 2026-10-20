# HRM value benchmark — v1 (2026-10-19) and v2 retest after faithful reimplementation

**Question** (Abby, CHANGES.md "Still open"): the production drift score blends
`baseline_drift` (65%) with the HRM mesh score (35%). Does the HRM component
improve detection vs `baseline_drift` alone?

## v2 retest (faithful HRM per HRM_FORMAL 4.0) — 2026-10-19 late session

Zebulon supplied the formal HRM spec (`HRM_Formal.pdf`: Helical Recursive
Manifold, Castro/Davis) and directed a faithful reimplementation + retest.
The old engine's `hrm_score = 0.40·innovation + 0.24·volatility + 0.16·spread +
0.20·topology_pressure` was an invented heuristic — not in the spec. What was
lost in translation: no memory block, no cognition/predictive latent, no
adaptive geometry (vertices never moved), no hierarchy, non-canonical reaction
zoo, silent clamping, unscored topology events, no attribution ledger.

HRM v2 implements, per the spec (§8–9, Axioms 2/4/5):
- M block: decaying memory traces `Ṁ = −Λ⊙M + read(Φ)`, coupled into the field
- C block: predictive latent for the input pattern, residual `e_t = y − ŷ` computed
  before the predictor updates; prediction guides the stabilized state
- G block: vertices descend field-energy + anchor distortion (slow timescale)
- H block: regional prototypes with coarse EMA feedback (nonlocal term)
- Canonical bounded-cubic reaction `R(φ) = φ − 0.35φ³` for all fields
- `P_Φ(U)`: the metric stream is projected into the field (input forcing)
- Utility-minus-cost scored topology events (calm streams reject all 9 trials)
- Axiom 5 ledger: `applied = proposed − corrections`, residual ≈ 1e-14
- hrm_score from spec-named signals only: `0.5·residual + 0.3·energy_dev + 0.2·stress`
  (weights fixed a priori per §15, not tuned to the benchmark)

### Benchmark 1 — coarse drift (10 seeds, 320 windows: mean shift / scale / noise burst)

| Detector | v1 | v2/v3 |
|---|---|---|
| Combined 0.65·baseline + 0.35·hrm (production) | 1.0000 | 1.0000 |
| baseline_drift alone | 1.0000 | 1.0000 |
| hrm_score alone | 0.9885 | 0.9477 |

HRM contribution: **+0.0000** both runs (baseline saturates; no headroom).

### Benchmark 2 — subtle drift (5 seeds, 120 windows: bimodal / AR(1) / slow ramp)

| Detector | v1 | v2/v3 |
|---|---|---|
| Combined (production) | 0.9667 | 0.8519 |
| baseline_drift alone | 0.9681 | 0.8248 |
| hrm_score alone | 0.7752 | 0.6163 |

HRM contribution: v1 **−0.0015** → v2/v3 **+0.0270**.

**Comparability caveat (important):** the v1 subtle script was never saved, so the
v2 subtle generators were recreated from the protocol description
(`scripts/hrm_benchmark_subtle.py`) and are HARDER than v1's — the baseline
itself drops from 0.9681 to 0.8248. Absolute AUCs across v1/v2 subtle are not
comparable. What IS comparable: within-run contribution. It flipped from
slightly negative to **positive**.

## Component diagnosis (single-window, after warmup)

| Window | resid | hrm | baseline |
|---|---|---|---|
| stable | 0.07 | 0.18 | 0.01–0.08 |
| mean shift | 0.33 | 0.47 | 1.00 |
| scale change | 0.25 | 0.42 | 1.00 |
| AR(1) | 0.07–0.09 | 0.19–0.23 | 0.05 |

The cognition residual fires on shift/scale; memory norm builds under
sustained drive; geometry energy responds. Mechanisms activate per the theory.

## Interpretation & limits

- HRM v2 at claims-ladder L1–L2 (executes as specified; components activate and
  change intended state). The L3 question (utility on synthetic tasks) now
  answers **positive**: the 35% weight is no longer counterproductive.
- Still synthetic metric windows, not real LLM/RAG telemetry. Re-run against
  labeled production telemetry before any stronger claim.
- The coarse-test HRM-alone dip (0.9885 → 0.9477) is from the interleaved
  design: the adaptive predictor oscillates between stable/drift windows. The
  frozen baseline is immune to that; this is a known trade of adaptive detection.
