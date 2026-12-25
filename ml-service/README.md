# AgriProfit AI ML Service

Foundation scaffold (Module 1). No trained ML models are loaded yet.

## Run (Windows PowerShell)
```powershell
cd C:\AgriProfit\ml-service
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --port 8000
```

## Health
- GET http://localhost:8000/health
- GET http://localhost:8000/model-info
