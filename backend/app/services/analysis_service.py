from app.models.enums import (
    EvidenceStatus,
    RequirementClassification,
)
from app.models.response import AnalysisResponse
from app.services.gemini_service import generate_analysis
from app.validators.evidence_validator import validate_evidence_quote


def validate_evidence(
    original_request: str,
    analysis: AnalysisResponse,
) -> AnalysisResponse:
    """
    Check every AI-generated evidence quotation against the original request.

    Exact quotation presence is checked after whitespace normalization.
    This does not prove that the quotation semantically supports the finding.
    """

    for requirement in analysis.requirements:
        quote = requirement.evidence.quote

        if quote and validate_evidence_quote(original_request, quote):
            requirement.evidence.quote_status = EvidenceStatus.FOUND
        else:
            requirement.evidence.quote_status = (
                EvidenceStatus.NOT_FOUND
                if quote
                else EvidenceStatus.NOT_APPLICABLE
            )

            if requirement.classification == RequirementClassification.CONFIRMED:
                requirement.classification = RequirementClassification.UNCLEAR

    for assumption in analysis.potential_assumptions:
        quote = assumption.evidence.quote

        if quote and validate_evidence_quote(original_request, quote):
            assumption.evidence.quote_status = EvidenceStatus.FOUND
        else:
            assumption.evidence.quote_status = (
                EvidenceStatus.NOT_FOUND
                if quote
                else EvidenceStatus.NOT_APPLICABLE
            )

    for possibility in analysis.future_possibilities:
        quote = possibility.evidence.quote

        if quote and validate_evidence_quote(original_request, quote):
            possibility.evidence.quote_status = EvidenceStatus.FOUND
        else:
            possibility.evidence.quote_status = (
                EvidenceStatus.NOT_FOUND
                if quote
                else EvidenceStatus.NOT_APPLICABLE
            )

    return analysis


def analyze_client_request(original_request: str) -> AnalysisResponse:
    """
    Generate an AI analysis and validate its evidence before returning it.
    """

    analysis = generate_analysis(original_request)

    validated_analysis = validate_evidence(
        original_request=original_request,
        analysis=analysis,
    )

    return validated_analysis