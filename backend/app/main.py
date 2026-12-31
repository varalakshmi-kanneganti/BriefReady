
from fastapi import FastAPI

from app.api.analysis import router as analysis_router
from app.core.config import settings


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "BriefReady — an evidence-first AI requirement "
        "clarity system."
    ),
)


@app.get("/", tags=["Health"])
def root():
    return {
        "message": "BriefReady API is running.",
        "status": "healthy",
    }


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "BriefReady API",
    }


app.include_router(
    analysis_router,
    prefix=settings.api_v1_prefix,
)