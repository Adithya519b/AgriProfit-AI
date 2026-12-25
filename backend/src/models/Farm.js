const mongoose = require('mongoose');

const IRRIGATION_TYPES = ['rainfed', 'canal', 'borewell', 'drip', 'sprinkler', 'mixed', 'other'];
const IRRIGATION_AVAILABILITY = ['none', 'partial', 'full'];
const FARMING_TYPES = ['conventional', 'organic', 'natural', 'mixed'];
const AREA_UNITS = ['acre', 'hectare'];
const LOCATION_SOURCES = ['gps', 'map', 'manual'];

const farmSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: [true, 'Farm name is required'], trim: true, minlength: 2, maxlength: 100 },
    area: {
      value: { type: Number, required: [true, 'Farm area is required'], min: [0.01, 'Farm area must be greater than 0'] },
      unit: { type: String, enum: { values: AREA_UNITS, message: 'Area unit must be acre or hectare' }, default: 'acre' },
    },
    irrigationType: { type: String, enum: { values: IRRIGATION_TYPES, message: 'Invalid irrigation type' }, required: [true, 'Irrigation type is required'] },
    irrigationAvailability: { type: String, enum: { values: IRRIGATION_AVAILABILITY, message: 'Invalid irrigation availability' }, required: [true, 'Irrigation availability is required'] },
    farmingType: { type: String, enum: { values: FARMING_TYPES, message: 'Invalid farming type' }, required: [true, 'Farming type is required'] },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point', required: true },
      coordinates: {
        type: [Number], // [lng, lat]
        required: [true, 'Location coordinates are required'],
        validate: {
          validator: function (coords) {
            if (!Array.isArray(coords) || coords.length !== 2) return false;
            const [lng, lat] = coords;
            return typeof lng === 'number' && typeof lat === 'number' && Number.isFinite(lng) && Number.isFinite(lat) && lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90;
          },
          message: 'Coordinates must be [longitude, latitude] within valid ranges',
        },
      },
    },
    locationSource: { type: String, enum: { values: LOCATION_SOURCES, message: 'Invalid location source' }, default: 'map' },
    addressNote: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

farmSchema.index({ location: '2dsphere' });
farmSchema.index({ owner: 1, createdAt: -1 });

farmSchema.methods.toSafeObject = function () {
  const coords = (this.location && this.location.coordinates) || [0, 0];
  return {
    id: this._id,
    owner: this.owner,
    name: this.name,
    area: this.area,
    irrigationType: this.irrigationType,
    irrigationAvailability: this.irrigationAvailability,
    farmingType: this.farmingType,
    location: { type: this.location?.type || 'Point', coordinates: coords, latitude: coords[1], longitude: coords[0] },
    locationSource: this.locationSource,
    addressNote: this.addressNote,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('Farm', farmSchema);
module.exports.IRRIGATION_TYPES = IRRIGATION_TYPES;
module.exports.IRRIGATION_AVAILABILITY = IRRIGATION_AVAILABILITY;
module.exports.FARMING_TYPES = FARMING_TYPES;
module.exports.AREA_UNITS = AREA_UNITS;
module.exports.LOCATION_SOURCES = LOCATION_SOURCES;
