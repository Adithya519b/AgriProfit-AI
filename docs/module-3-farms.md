# Module 3 - Farm Management and Location

## Objective
Allow authenticated farmers to register and manage farm plots with location, area, irrigation, and farming details.

## Implemented
- Farm model (MongoDB/Mongoose) with owner reference, GeoJSON Point location (2dsphere index), validation.
- Protected farm CRUD API (`/api/farms`) with ownership checks.
- Frontend My Farms page: add/edit/delete/list farms.
- Location picker using Leaflet + OpenStreetMap tiles: map click, GPS (`navigator.geolocation`), manual lat/lng entry.
- Dashboard farm count wired to real API.

## Farm fields
- name (required)
- area.value + area.unit (`acre` | `hectare`)
- irrigationType (`rainfed`|`canal`|`borewell`|`drip`|`sprinkler`|`mixed`|`other`)
- irrigationAvailability (`none`|`partial`|`full`)
- farmingType (`conventional`|`organic`|`natural`|`mixed`)
- location (GeoJSON Point: [longitude, latitude], validated ranges)
- locationSource (`gps`|`map`|`manual`)
- addressNote (optional)

## API
- POST `/api/farms` (auth)
- GET `/api/farms` (auth, own farms)
- GET `/api/farms/:id` (auth, owner only)
- PUT `/api/farms/:id` (auth, owner only)
- DELETE `/api/farms/:id` (auth, owner only)

## Notes / limits
- No reverse geocoding/village boundary lookup (no external API key). User can add an address/landmark note manually.
- Coordinates are user-provided (GPS/map/manual) and validated; not verified against cadastral records.
- Uses local MongoDB by default (`mongodb://127.0.0.1:27017/agriprofit`).
