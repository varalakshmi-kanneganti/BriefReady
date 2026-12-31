from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_root_endpoint():
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_health_endpoint():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_analysis_rejects_short_request():
    response = client.post(
        "/api/v1/analysis",
        json={"client_request": "Too short"},
    )

    assert response.status_code == 422


def test_analysis_rejects_missing_request():
    response = client.post(
        "/api/v1/analysis",
        json={},
    )

    assert response.status_code == 422


def test_analysis_rejects_unexpected_fields():
    response = client.post(
        "/api/v1/analysis",
        json={
            "client_request": (
                "Build a website where customers can browse products."
            ),
            "unexpected_field": "not allowed",
        },
    )

    assert response.status_code == 422