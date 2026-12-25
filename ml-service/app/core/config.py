import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    def __init__(self) -> None:
        self.app_name = os.getenv("APP_NAME", "AgriProfit AI ML Service")
        self.app_env = os.getenv("NODE_ENV", os.getenv("APP_ENV", "development"))
        self.ml_service_port = int(os.getenv("ML_SERVICE_PORT", "8000"))
        self.allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5000,http://localhost:5173")
        self.model_version = os.getenv("MODEL_VERSION", "0.1.0-foundation")

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]


settings = Settings()
