
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.analysis import router as analysis_router
from app.core.config import settings


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "BriefReady: an evidence-first AI requirement "
        "clarity system."
    ),
)


# Local development origins.
allowed_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

# Add the deployed frontend URL when configured on Render.
if settings.frontend_url:
    allowed_origins.append(settings.frontend_url.rstrip("/"))


app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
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
