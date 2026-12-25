const Farm = require('../models/Farm');
const WeatherRecord = require('../models/WeatherRecord');
const { getFarmWeather } = require('../services/weatherService');
const { getSeasonContext } = require('../utils/seasonUtils');

async function getWeatherForFarm(req, res, next) {
  try {
    const farm = await Farm.findOne({ _id: req.params.farmId, owner: req.user._id });
    if (!farm) return res.status(404).json({ success: false, message: 'Farm not found.' });

    const lat = farm.location?.coordinates?.[1];
    const lon = farm.location?.coordinates?.[0];
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return res.status(400).json({ success: false, message: 'Farm location coordinates are missing or invalid.' });
    }

    const weather = await getFarmWeather(lat, lon);
    const season = getSeasonContext(new Date());

    // best-effort record (do not fail response if save fails)
    try {
      await WeatherRecord.create({ owner: req.user._id, farm: farm._id, latitude: lat, longitude: lon, source: 'open-meteo', fetchedAt: new Date(weather.meta.fetchedAt), payload: { weather, season } });
    } catch (e) { /* ignore */ }

    return res.json({
      success: true,
      farm: { id: farm._id, name: farm.name, latitude: lat, longitude: lon },
      season,
      weather,
    });
  } catch (err) {
    if (err.status === 503) {
      // fallback to last stored record
      try {
        const last = await WeatherRecord.findOne({ owner: req.user._id, farm: req.params.farmId }).sort({ fetchedAt: -1 });
        if (last?.payload?.weather) {
          return res.status(200).json({
            success: true,
            stale: true,
            message: 'Live weather unavailable. Showing last saved weather record.',
            farm: { id: req.params.farmId, name: farm?.name },
            season: last.payload.season || getSeasonContext(new Date()),
            weather: last.payload.weather,
            fetchedAt: last.fetchedAt,
          });
        }
      } catch (_) { /* ignore */ }
      return res.status(503).json({ success: false, message: err.message, details: err.details || [] });
    }
    next(err);
  }
}

module.exports = { getWeatherForFarm };
