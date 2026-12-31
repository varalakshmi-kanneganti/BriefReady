
export type RequirementClassification =
    | "confirmed"
    | "unclear"
    | "missing";

export type ReviewStatus =
    | "not_reviewed"
    | "reviewed"
    | "resolved";

export type EvidenceStatus =
    | "found"
    | "not_found"
    | "not_applicable";

export type AssumptionStatus =
    | "awaiting_review"
    | "approved"
    | "rejected";

export type ClarificationPriority =
    | "high"
    | "medium"
    | "low";

export interface Evidence {
    quote: string;
    quote_status: EvidenceStatus;
}

export interface Requirement {
    id: string;
    title: string;
    description: string;
    classification: RequirementClassification;
    evidence: Evidence;
    review_status: ReviewStatus;
}

export interface PotentialAssumption {
    id: string;
    title: string;
    description: string;
    rationale: string;
    evidence: Evidence;
    status: AssumptionStatus;
}

export interface FuturePossibility {
    id: string;
    title: string;
    description: string;
    evidence: Evidence;
}

export interface ClarificationQuestion {
    id: string;
    question: string;
    rationale: string;
    priority: ClarificationPriority;
    related_requirement_ids: string[];
}

export interface ProjectBrief {
    overview: string;
    confirmed_requirements: string[];
    unclear_or_missing_items: string[];
    potential_assumptions: string[];
    future_possibilities: string[];
    open_questions: string[];
    scope_boundaries: string[];
}

export interface AnalysisMetadata {
    model: string;
    schema_version: string;
    evidence_validation: string;
    human_review_required: boolean;
}

export interface AnalysisResponse {
    schema_version: string;
    requirements: Requirement[];
    potential_assumptions: PotentialAssumption[];
    future_possibilities: FuturePossibility[];
    clarification_questions: ClarificationQuestion[];
    project_brief: ProjectBrief;
    analysis_metadata: AnalysisMetadata;
}

export interface AnalysisRequest {
    client_request: string;
}
