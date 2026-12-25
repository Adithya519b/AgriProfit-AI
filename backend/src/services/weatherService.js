const axios = require('axios');

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';
const SOURCE = { name: 'Open-Meteo', url: 'https://open-meteo.com/', license: 'CC BY 4.0', note: 'Weather data by Open-Meteo.com. Forecasts are short-term model outputs; not a full-season prediction.' };

const cache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

function cacheKey(lat, lon) {
  return `${Number(lat).toFixed(3)},${Number(lon).toFixed(3)}`;
}
function getCache(lat, lon) {
  const entry = cache.get(cacheKey(lat, lon));
  if (!entry) return null;
  if (Date.now() - entry.at > CACHE_TTL_MS) { cache.delete(cacheKey(lat, lon)); return null; }
  return entry.data;
}
function setCache(lat, lon, data) { cache.set(cacheKey(lat, lon), { at: Date.now(), data }); }

function roundCoord(n) { return Math.round(Number(n) * 1000) / 1000; }

function formatDate(d) { return d.toISOString().slice(0, 10); }

async function fetchForecast(lat, lon) {
  const params = {
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,precipitation_probability,precipitation,rain,relative_humidity_2m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,rain_sum,precipitation_probability_max,wind_speed_10m_max',
    timezone: 'auto',
    forecast_days: 7,
  };
  const res = await axios.get(FORECAST_URL, { params, timeout: 15000 });
  return res.data;
}

async function fetchHistorical(lat, lon) {
  const end = new Date();
  end.setDate(end.getDate() - 2); // archive has delay
  const start = new Date(end);
  start.setDate(start.getDate() - 29); // ~30 days
  const params = {
    latitude: lat,
    longitude: lon,
    start_date: formatDate(start),
    end_date: formatDate(end),
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,rain_sum',
    timezone: 'auto',
  };
  const res = await axios.get(ARCHIVE_URL, { params, timeout: 15000 });
  return res.data;
}

function mapCurrent(data) {
  const c = data.current || {};
  const units = data.current_units || {};
  return {
    time: c.time || null,
    temperatureC: c.temperature_2m ?? null,
    humidityPercent: c.relative_humidity_2m ?? null,
    precipitationMm: c.precipitation ?? null,
    rainMm: c.rain ?? null,
    windSpeedKmh: c.wind_speed_10m ?? null,
    weatherCode: c.weather_code ?? null,
    units: { temperature: units.temperature_2m || '°C', humidity: units.relative_humidity_2m || '%', precipitation: units.precipitation || 'mm', wind: units.wind_speed_10m || 'km/h' },
  };
}

function mapDailyForecast(data) {
  const d = data.daily || {};
  const times = d.time || [];
  return times.map((t, i) => ({
    date: t,
    weatherCode: d.weather_code?.[i] ?? null,
    tempMaxC: d.temperature_2m_max?.[i] ?? null,
    tempMinC: d.temperature_2m_min?.[i] ?? null,
    precipitationMm: d.precipitation_sum?.[i] ?? null,
    rainMm: d.rain_sum?.[i] ?? null,
    precipProbabilityMaxPct: d.precipitation_probability_max?.[i] ?? null,
    windSpeedMaxKmh: d.wind_speed_10m_max?.[i] ?? null,
  }));
}

function mapHourlyNext24(data) {
  const h = data.hourly || {};
  const times = h.time || [];
  const now = new Date();
  const rows = [];
  for (let i = 0; i < times.length && rows.length < 24; i++) {
    const t = new Date(times[i]);
    if (Number.isNaN(t.getTime()) || t < new Date(now.getTime() - 60 * 60 * 1000)) continue;
    rows.push({
      time: times[i],
      temperatureC: h.temperature_2m?.[i] ?? null,
      precipitationProbabilityPct: h.precipitation_probability?.[i] ?? null,
      precipitationMm: h.precipitation?.[i] ?? null,
      rainMm: h.rain?.[i] ?? null,
      humidityPercent: h.relative_humidity_2m?.[i] ?? null,
    });
  }
  return rows;
}

function mapHistorical(data) {
  const d = data.daily || {};
  const times = d.time || [];
  return times.map((t, i) => ({
    date: t,
    tempMaxC: d.temperature_2m_max?.[i] ?? null,
    tempMinC: d.temperature_2m_min?.[i] ?? null,
    precipitationMm: d.precipitation_sum?.[i] ?? null,
    rainMm: d.rain_sum?.[i] ?? null,
  }));
}

async function getFarmWeather(latitude, longitude) {
  const lat = roundCoord(latitude);
  const lon = roundCoord(longitude);
  const cached = getCache(lat, lon);
  if (cached) return { ...cached, meta: { ...cached.meta, cached: true } };

  const errors = [];
  let forecast = null;
  let historical = null;

  try { forecast = await fetchForecast(lat, lon); }
  catch (err) { errors.push(`Forecast unavailable: ${err.message}`); }

  try { historical = await fetchHistorical(lat, lon); }
  catch (err) { errors.push(`Historical unavailable: ${err.message}`); }

  if (!forecast && !historical) {
    const error = new Error('Weather service unavailable. Please try again later.');
    error.status = 503;
    error.details = errors;
    throw error;
  }

  const result = {
    current: forecast ? mapCurrent(forecast) : null,
    dailyForecast: forecast ? mapDailyForecast(forecast) : [],
    hourlyNext24: forecast ? mapHourlyNext24(forecast) : [],
    historicalRecent: historical ? mapHistorical(historical) : [],
    meta: {
      source: SOURCE,
      fetchedAt: new Date().toISOString(),
      latitude: lat,
      longitude: lon,
      timezone: forecast?.timezone || historical?.timezone || null,
      forecastDays: forecast ? 7 : 0,
      historicalDays: historical ? (historical.daily?.time?.length || 0) : 0,
      cached: false,
      warnings: errors,
    },
  };
  setCache(lat, lon, result);
  return result;
}

function clearWeatherCache() { cache.clear(); }

module.exports = { getFarmWeather, clearWeatherCache, SOURCE };
