const mongoose = require('mongoose');

const cropSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    scientificName: { type: String, trim: true, default: '' },
    localNames: { te: { type: String, trim: true, default: '' }, en: { type: String, trim: true, default: '' } },
    category: { type: String, enum: ['cereal', 'pulse', 'oilseed', 'vegetable', 'spice', 'fiber', 'other'], required: true },
    seasons: [{ type: String, enum: ['kharif', 'rabi', 'zaid', 'year-round'] }],
    durationDays: { min: { type: Number, min: 0 }, max: { type: Number, min: 0 } },
    soil: {
      types: [{ type: String, trim: true }],
      ph: { min: { type: Number, min: 0, max: 14 }, max: { type: Number, min: 0, max: 14 } },
      drainage: { type: String, trim: true, default: '' },
      notes: { type: String, trim: true, default: '' },
    },
    climate: {
      temperatureC: { min: Number, max: Number, optimalMin: Number, optimalMax: Number },
      rainfallMm: { min: Number, max: Number },
      notes: { type: String, trim: true, default: '' },
    },
    waterRequirement: { level: { type: String, enum: ['low', 'medium', 'high', 'very-high'], default: 'medium' }, notes: { type: String, trim: true, default: '' } },
    yieldRange: { min: Number, max: Number, unit: { type: String, default: 'kg/acre' }, notes: { type: String, trim: true, default: '' } },
    regions: { state: { type: String, default: 'Andhra Pradesh' }, notes: { type: String, trim: true, default: '' } },
    suitabilityNotes: { type: String, trim: true, default: '' },
    risks: [{ type: String, trim: true }],
    sources: [{ title: String, url: String, note: String }],
    dataQuality: { type: String, enum: ['reference_range', 'field_verified', 'demo'], default: 'reference_range' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

cropSchema.index({ category: 1, isActive: 1 });

cropSchema.methods.toSafeObject = function () {
  return {
    id: this._id,
    name: this.name,
    scientificName: this.scientificName,
    localNames: this.localNames,
    category: this.category,
    seasons: this.seasons,
    durationDays: this.durationDays,
    soil: this.soil,
    climate: this.climate,
    waterRequirement: this.waterRequirement,
    yieldRange: this.yieldRange,
    regions: this.regions,
    suitabilityNotes: this.suitabilityNotes,
    risks: this.risks,
    sources: this.sources,
    dataQuality: this.dataQuality,
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('Crop', cropSchema);
