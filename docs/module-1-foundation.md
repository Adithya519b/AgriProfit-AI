# Module 1 - Project Foundation

## Objective
Create a runnable 3-app foundation (frontend, backend, ML service) with health checks and environment templates.

## What was implemented
- Root structure: `frontend/`, `backend/`, `ml-service/`, `docs/`
- Frontend: Vite + React 19 scaffold, Bootstrap 5 + custom CSS (green/teal theme), React Router, Axios, Leaflet/Recharts deps, landing + dashboard + 404 pages, service health status panel.
- Backend: Express app with helmet/cors/morgan/json middleware, health endpoint, env config, MongoDB connection module (safe startup when `MONGODB_URI` is missing).
- ML service: FastAPI app with `/health` and `/model-info` placeholder (no trained models yet), Python venv + dependencies.
- `.env.example` files for all apps; root `.gitignore`; README.

## External services
- No API keys used in Module 1.
- MongoDB Atlas selected as target DB (URI will be requested only when DB-backed features are implemented).

## Verification
- Backend health endpoint returns JSON OK.
- ML health/model-info endpoints return JSON OK.
- Frontend production build succeeds (`vite build`).
