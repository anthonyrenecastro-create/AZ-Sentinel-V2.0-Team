from dataclasses import dataclass

from gateway.core.schemas import StabilizeRequest
from gateway.core.service import StabilizationService


@dataclass
class ReplayReport:
    total_requests: int
    high_risk_interventions: int
    avg_drift_score: float


def replay_requests(service: StabilizationService, requests: list[StabilizeRequest]) -> ReplayReport:
    if not requests:
        return ReplayReport(total_requests=0, high_risk_interventions=0, avg_drift_score=0.0)

    high_risk_interventions = 0
    total_drift = 0.0

    for req in requests:
        out = service.stabilize(req)
        total_drift += out.drift_score
        if "fallback-model" in out.actions or "human-review" in out.actions:
            high_risk_interventions += 1

    return ReplayReport(
        total_requests=len(requests),
        high_risk_interventions=high_risk_interventions,
        avg_drift_score=total_drift / len(requests),
    )
