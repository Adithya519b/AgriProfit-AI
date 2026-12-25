from datetime import datetime, timezone
from fastapi import APIRouter
from app.core.config import settings

router = APIRouter()


@router.get("/health")
def health():
    return {
        "success": True,
        "service": "agriprofit-ml-service",
        "status": "ok",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "environment": settings.app_env,
        "modelVersion": settings.model_version,
    }


@router.get("/model-info")
def model_info():
    return {
        "success": True,
        "service": "agriprofit-ml-service",
        "modelVersion": settings.model_version,
        "status": "foundation-scaffold",
        "models": {
            "cropSuitability": {
                "loaded": False,
                "algorithm": None,
                "trainedOn": None,
                "notes": "No trained model loaded yet. Rule-based recommendations will be used until Module 9.",
            },
            "yieldPrediction": {
                "loaded": False,
                "algorithm": None,
                "trainedOn": None,
                "notes": "No trained model loaded yet. Yield estimation will use documented/rule-based method until Module 9.",
            },
        },
        "disclaimer": "This is a foundation placeholder. No real agricultural predictions are being made by ML in this module.",
    }
