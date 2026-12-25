# AgriProfit AI

AI-Based Profitable Crop Recommendation and Agricultural Decision Support System (Andhra Pradesh focus).

## Project Status
- **Module 0:** Completed (workspace inspection & planning) — approved.
- **Module 1:** Completed (project foundation) — approved.
- **Module 2:** Frontend UI and Authentication — implemented, pending review/approval.

## Stack (Module 2)
- **Frontend:** React 19 + Vite (JavaScript), Bootstrap 5 + custom CSS, React Router, Axios, Recharts, Leaflet/React-Leaflet
- **Backend:** Node.js + Express, Mongoose, JWT/bcrypt auth, dotenv, helmet, cors, morgan, express-validator
- **ML Service:** Python + FastAPI, scikit-learn/pandas/numpy/joblib (model training in Module 9)
- **Database:** MongoDB Atlas via `MONGODB_URI` (backend starts without DB for health checks, but auth endpoints require DB)

## Folder Structure
```text
AgriProfit-AI/ (C:\AgriProfit)
  frontend/      # React + Vite UI
  backend/       # Express API
  ml-service/    # FastAPI ML service
  docs/          # Project documentation
  README.md
  .gitignore
```

## Prerequisites
- Node.js (v20+) and npm
- Python 3.11+ (tested with 3.13) and pip
- MongoDB Atlas account (needed when DB features are enabled; not required for Module 1 startup)

## Setup & Run (Windows PowerShell)

### 1) Frontend
```powershell
cd C:\AgriProfit\frontend
Copy-Item .env.example .env   # optional (defaults work for local dev)
npm install
npm run dev
```
Expected: Vite dev server at `http://localhost:5173`.

### 2) Backend
```powershell
cd C:\AgriProfit\backend
Copy-Item .env.example .env   # edit values later; do NOT commit .env
npm install
npm run dev
```
Expected: server at `http://localhost:5000`, health at `http://localhost:5000/api/health`.
Note: if `MONGODB_URI` is not set, backend still starts and reports DB as not configured.

### 3) ML Service
```powershell
cd C:\AgriProfit\ml-service
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --port 8000
```
Expected: service at `http://localhost:8000`, health at `http://localhost:8000/health`.

## Environment Variables
- `frontend/.env.example` — frontend API base URL
- `backend/.env.example` — port, MongoDB Atlas URI, JWT secret, ML/Client URLs
- `ml-service/.env.example` — ML service port/origins/model version

Never commit real secrets. Use `.env` files locally.

## Health Endpoints
- Backend: `GET /api/health`
- ML: `GET /health`, `GET /model-info`

## Notes
- No real agricultural predictions/market prices/soil values are fabricated.
- This is a foundation build; core features are implemented module-by-module with approval gates.
