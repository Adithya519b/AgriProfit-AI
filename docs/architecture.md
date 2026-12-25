# AgriProfit AI - Architecture (Module 1)

## Applications
- **Frontend (React/Vite):** user interface, calls backend REST API.
- **Backend (Express):** auth/business API, MongoDB access, external integrations, ML orchestration.
- **ML Service (FastAPI):** model loading/prediction endpoints (foundation only in Module 1).

## Module 1 Runtime
- Frontend: http://localhost:5173
- Backend: http://localhost:5000 (`/api/health`)
- ML Service: http://localhost:8000 (`/health`, `/model-info`)

## Data/Integration Principles
- MongoDB Atlas for DB (URI via env; not required for Module 1 startup).
- No secrets in source control; `.env.example` only.
- No fabricated agricultural/market/soil data.
- Rule-based/real-data approach will be documented per module.
