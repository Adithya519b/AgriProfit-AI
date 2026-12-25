from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.routes import router as api_router

app = FastAPI(
    title=settings.app_name,
    version=settings.model_version,
    description="AgriProfit AI ML microservice for crop suitability and yield prediction (foundation scaffold).",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/")
def root():
    return {
        "service": "agriprofit-ml-service",
        "status": "running",
        "health": "/health",
        "modelInfo": "/model-info",
    }
