const mongoose = require('mongoose');

const weatherRecordSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    farm: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm', required: true, index: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    source: { type: String, default: 'open-meteo' },
    fetchedAt: { type: Date, default: Date.now, index: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

weatherRecordSchema.index({ owner: 1, farm: 1, fetchedAt: -1 });

module.exports = mongoose.model('WeatherRecord', weatherRecordSchema);
