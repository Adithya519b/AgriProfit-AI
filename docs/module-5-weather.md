# Module 5 - Weather Intelligence

## Objective
Provide farm-location weather context (current, short-term forecast, recent history) and season context for decision support.

## External service (evaluated first)
- Provider: Open-Meteo (`https://api.open-meteo.com/v1/forecast`, `https://archive-api.open-meteo.com/v1/archive`)
- API key: **not required** for non-commercial use.
- Terms/licence: CC BY 4.0 attribution required; non-commercial free tier (10k/day, 5k/hour, 600/min). Data provided "as is" (no accuracy/uptime warranty).
- Project use: academic/demo (non-commercial). UI shows attribution and forecast disclaimer.

## Implemented
- Backend weather service fetches current + hourly + 7-day daily forecast + recent ~30-day historical archive by farm coordinates.
- In-memory cache (10 min) to reduce API calls.
- Weather records saved to MongoDB (`WeatherRecord`) for fallback/audit; stale fallback returned when live fetch fails and prior record exists.
- Season context utility (current + upcoming season from current date; general AP/India calendar guide with disclaimer).
- Protected endpoint: `GET /api/weather/farm/:farmId` (owner/farm validation).
- Frontend Weather page (`/weather`): farm selector, current cards, next-24h chart, 7-day forecast chart, 30-day history chart, season card, source attribution.

## Data integrity / labels
- Forecast clearly labeled short-term (7 days), not full-season prediction.
- Historical labeled as archive/reanalysis (past data).
- Source and fetched time shown. No guessed values when unavailable; errors/stale state shown.

## Tests
- `backend/test/weather.test.js`: auth, invalid farm id, ownership, success payload + season, missing coords, provider failure 503, cache hit.
