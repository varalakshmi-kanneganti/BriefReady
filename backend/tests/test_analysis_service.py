from app.models.enums import (
    EvidenceStatus,
    RequirementClassification,
)
from app.models.response import (
    AnalysisMetadata,
    AnalysisResponse,
    Evidence,
    ProjectBrief,
    Requirement,
)
from app.services.analysis_service import validate_evidence


def create_test_analysis():
    return AnalysisResponse(
        requirements=[
            Requirement(
                id="R1",
                title="Product browsing",
                description="Customers can browse products.",
                classification=RequirementClassification.CONFIRMED,
                evidence=Evidence(
                    quote="browse products",
                    quote_status=EvidenceStatus.NOT_APPLICABLE,
                ),
            ),
            Requirement(
                id="R2",
                title="Online payments",
                description="Customers can pay online.",
                classification=RequirementClassification.CONFIRMED,
                evidence=Evidence(
                    quote="online payment processing",
                    quote_status=EvidenceStatus.NOT_APPLICABLE,
                ),
            ),
        ],
        project_brief=ProjectBrief(
            overview="Test project."
        ),
        analysis_metadata=AnalysisMetadata(
            model="test-model"
        ),
    )


def test_supported_requirement_remains_confirmed():
    analysis = create_test_analysis()

    result = validate_evidence(
        "Customers can browse products.",
        analysis,
    )

    assert result.requirements[0].classification == (
        RequirementClassification.CONFIRMED
    )
    assert result.requirements[0].evidence.quote_status == EvidenceStatus.FOUND


def test_unsupported_confirmed_requirement_is_downgraded():
    analysis = create_test_analysis()

    result = validate_evidence(
        "Customers can browse products.",
        analysis,
    )

    assert result.requirements[1].classification == (
        RequirementClassification.UNCLEAR
    )
    assert result.requirements[1].evidence.quote_status == EvidenceStatus.NOT_FOUND