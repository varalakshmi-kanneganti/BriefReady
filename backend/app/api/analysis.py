from fastapi import APIRouter, HTTPException, status

from app.models.request import AnalysisRequest
from app.models.response import AnalysisResponse
from app.services.analysis_service import analyze_client_request


router = APIRouter(
    prefix="/analysis",
    tags=["Requirement Analysis"],
)


@router.post(
    "",
    response_model=AnalysisResponse,
    status_code=status.HTTP_200_OK,
)
def analyze_request(
    request: AnalysisRequest,
) -> AnalysisResponse:
    """
    Analyse an original client request and validate its evidence.
    """

    try:
        return analyze_client_request(request.client_request)

    except RuntimeError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "ANALYSIS_SERVICE_UNAVAILABLE",
                "message": "The analysis service is currently unavailable. Please try again.",
            },
        ) from None

    except Exception:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={
                "code": "ANALYSIS_FAILED",
                "message": "We could not complete the analysis. Please try again.",
            },
        ) from None