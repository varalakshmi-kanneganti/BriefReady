
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import (
    AssumptionStatus,
    ClarificationPriority,
    EvidenceStatus,
    RequirementClassification,
    ReviewStatus,
)


class Evidence(BaseModel):
    model_config = ConfigDict(extra="forbid")

    quote: str = Field(
        ...,
        description="Exact quotation copied from the original client request.",
    )
    quote_status: EvidenceStatus


class Requirement(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    title: str
    description: str
    classification: RequirementClassification
    evidence: Evidence
    review_status: ReviewStatus = ReviewStatus.NOT_REVIEWED


class PotentialAssumption(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    title: str
    description: str
    rationale: str
    evidence: Evidence
    status: AssumptionStatus = AssumptionStatus.AWAITING_REVIEW


class FuturePossibility(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    title: str
    description: str = Field(
        ...,
        description=(
            "Describe the possible later-phase idea without treating it as "
            "automatically included in or explicitly excluded from the current "
            "phase. State if current-phase status is unresolved."
        ),
    )
    evidence: Evidence


class ClarificationQuestion(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    question: str = Field(
        ...,
        description=(
            "Neutral clarification question that does not presuppose an "
            "unresolved scope decision."
        ),
    )
    rationale: str
    priority: ClarificationPriority
    related_requirement_ids: list[str] = Field(default_factory=list)


class ProjectBrief(BaseModel):
    model_config = ConfigDict(extra="forbid")

    overview: str
    confirmed_requirements: list[str] = Field(default_factory=list)
    unclear_or_missing_items: list[str] = Field(default_factory=list)
    potential_assumptions: list[str] = Field(default_factory=list)
    future_possibilities: list[str] = Field(
        default_factory=list,
        description=(
            "Ideas mentioned for potential later phases. Do not describe them "
            "as automatically included in or explicitly excluded from the "
            "current phase unless the client explicitly says so."
        ),
    )
    open_questions: list[str] = Field(default_factory=list)
    scope_boundaries: list[str] = Field(
        default_factory=list,
        description=(
            "Only record explicit exclusions clearly stated by the client. "
            "Describe unstated current-phase status for uncertain or "
            "later-phase items as unresolved or requiring clarification."
        ),
    )


class AnalysisMetadata(BaseModel):
    model_config = ConfigDict(extra="forbid")

    model: str
    schema_version: str = "1.0"
    evidence_validation: str = "exact_quote_presence_only"
    human_review_required: bool = True


class AnalysisResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    schema_version: str = "1.0"
    requirements: list[Requirement] = Field(default_factory=list)
    potential_assumptions: list[PotentialAssumption] = Field(default_factory=list)
    future_possibilities: list[FuturePossibility] = Field(default_factory=list)
    clarification_questions: list[ClarificationQuestion] = Field(
        default_factory=list
    )
    project_brief: ProjectBrief
    analysis_metadata: AnalysisMetadata
