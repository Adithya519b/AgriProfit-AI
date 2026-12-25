# Module 6 - Crop Database

## Objective
Provide a structured, AP-focused crop reference catalog for later rule-based recommendations.

## Implemented
- `Crop` Mongoose model (season, duration, soil pH/types, temp/rainfall ranges, water requirement, yield range, risks, sources, data quality).
- Seed dataset (`backend/src/seed/crops.seed.js`) for 8 crops: Paddy (Rice), Groundnut, Red Gram, Black Gram, Maize, Ragi, Chilli, Tomato.
- Seed command: `npm run seed:crops` (idempotent upsert by crop name).
- API: `GET /api/crops` (filters: season/category), `GET /api/crops/:id`.
- Frontend Crops page (`/crops`) with season/category filter and source/quality labels.
- Dashboard/nav links added.

## Data integrity
- Values are **general reference ranges** for academic/demo use, not district-specific guarantees.
- Each crop includes source references (ANGRAU/ICAR/IRRI etc. as applicable) and `dataQuality=reference_range`.
- No fabricated field measurements; yield ranges labeled as reference/variable.

## Sources used (representative)
- ANGRAU AP Paddy Outlook 2025-26 / ANGRAU outlook reports (AP crop context).
- ICAR-CRIDA rainfed rice book (general rice temp/pH ranges).
- IRRI Rice Knowledge Bank (general crop/water guidance).
- ICAR crop institutes (IIPR/IIMR/IIHR/DGR) for general agronomy context.

## Notes
- This is a reference catalog; Module 8 will apply rule checks against farm soil/weather/season/water and label missing data.
