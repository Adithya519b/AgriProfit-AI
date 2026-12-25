# Module 4 - Soil Analysis

## Objective
Allow farmers to record and manage soil information per farm for later crop suitability analysis.

## Implemented
- `SoilProfile` model linked to owner + farm.
- Fields: pH, nitrogen, phosphorus, potassium, organicCarbon, electricalConductivity, soilType, sampleDate, notes.
- Data-quality fields: `sourceType` (lab_report/manual/estimated/government_record/other), `qualityLevel` (lab_verified/farmer_reported/estimated).
- Optional soil test report upload (PDF/JPG/PNG/WEBP, max 5 MB), stored locally in `backend/uploads/soil-reports` (gitignored).
- Protected CRUD API: `/api/soil-profiles` + report download endpoint.
- Frontend Soil page (`/soil`): farm selection, add/edit/delete/list, source/quality labels, units shown, report link.
- Dashboard/nav link to Soil.

## Validation / integrity
- pH 0-14; nutrient/EC/OC non-negative (OC <= 100).
- At least one soil value or report required.
- Farm ownership enforced; users can access only their own farms/profiles.
- Missing values allowed (stored null) — no fabricated values.
- UI labels estimated vs lab-verified clearly.

## Geo-soil estimate investigation (no auto-fill)
- Considered ISRIC SoilGrids as a possible regional estimate source (public/global). Not integrated.
- Reason: values would be modeled estimates (not farm lab tests), need source/terms/rate-limit handling and clear labeling; GPS-based auto-fill can be misleading.
- Current module stores only user-provided/manual/lab/declared-estimate values.

## API
- POST `/api/soil-profiles` (auth, multipart for report)
- GET `/api/soil-profiles?farmId=` (auth)
- GET `/api/soil-profiles/:id` (auth)
- PUT `/api/soil-profiles/:id` (auth)
- DELETE `/api/soil-profiles/:id` (auth)
- GET `/api/soil-profiles/:id/report` (auth, owner-only)
