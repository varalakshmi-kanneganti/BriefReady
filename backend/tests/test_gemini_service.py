from types import SimpleNamespace

from pydantic import SecretStr

from app.services import gemini_service


def test_generate_analysis_enforces_backend_controlled_metadata(monkeypatch):
    fake_payload = {
        "schema_version": "1.0",
        "requirements": [],
        "potential_assumptions": [],
        "future_possibilities": [],
        "clarification_questions": [],
        "project_brief": {"overview": "Test project."},
        "analysis_metadata": {
            "model": "model-supplied-name",
            "schema_version": "9.9",
            "evidence_validation": "semantic_verified",
            "human_review_required": False,
        },
    }

    class FakeModels:
        def generate_content(self, **_kwargs):
            return SimpleNamespace(parsed=fake_payload, text=None)

    class FakeClient:
        def __init__(self, api_key: str):
            self.api_key = api_key
            self.models = FakeModels()

    monkeypatch.setattr(
        gemini_service.settings,
        "gemini_api_key",
        SecretStr("test-key"),
    )
    monkeypatch.setattr(
        gemini_service.settings,
        "gemini_model",
        "backend-configured-model",
    )
    monkeypatch.setattr(gemini_service.genai, "Client", FakeClient)

    result = gemini_service.generate_analysis(
        "Customers can browse products in the online store."
    )

    assert result.analysis_metadata.model == "backend-configured-model"
    assert result.analysis_metadata.schema_version == "1.0"
    assert (
        result.analysis_metadata.evidence_validation
        == "exact_quote_presence_only"
    )
    assert result.analysis_metadata.human_review_required is True
