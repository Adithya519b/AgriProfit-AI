const mongoose = require('mongoose');

const SOURCE_TYPES = ['lab_report', 'manual', 'estimated', 'government_record', 'other'];
const QUALITY_LEVELS = ['lab_verified', 'farmer_reported', 'estimated'];

const soilProfileSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    farm: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm', required: true, index: true },
    sampleDate: { type: Date },
    sourceType: { type: String, enum: { values: SOURCE_TYPES, message: 'Invalid soil data source type' }, required: [true, 'Source type is required'] },
    qualityLevel: { type: String, enum: { values: QUALITY_LEVELS, message: 'Invalid quality level' }, required: [true, 'Quality level is required'] },
    ph: { type: Number, min: [0, 'pH must be >= 0'], max: [14, 'pH must be <= 14'] },
    nitrogen: { type: Number, min: [0, 'Nitrogen cannot be negative'] }, // mg/kg
    phosphorus: { type: Number, min: [0, 'Phosphorus cannot be negative'] }, // mg/kg
    potassium: { type: Number, min: [0, 'Potassium cannot be negative'] }, // mg/kg
    organicCarbon: { type: Number, min: [0, 'Organic carbon cannot be negative'], max: [100, 'Organic carbon % must be <= 100'] }, // %
    electricalConductivity: { type: Number, min: [0, 'EC cannot be negative'] }, // dS/m
    soilType: { type: String, trim: true, maxlength: 60, default: '' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    reportFile: {
      originalName: { type: String, default: '' },
      fileName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      size: { type: Number, default: 0 },
      uploadedAt: { type: Date },
    },
  },
  { timestamps: true }
);

soilProfileSchema.index({ owner: 1, farm: 1, createdAt: -1 });

soilProfileSchema.methods.toSafeObject = function () {
  return {
    id: this._id,
    owner: this.owner,
    farm: this.farm,
    sampleDate: this.sampleDate || null,
    sourceType: this.sourceType,
    qualityLevel: this.qualityLevel,
    ph: this.ph ?? null,
    nitrogen: this.nitrogen ?? null,
    phosphorus: this.phosphorus ?? null,
    potassium: this.potassium ?? null,
    organicCarbon: this.organicCarbon ?? null,
    electricalConductivity: this.electricalConductivity ?? null,
    units: { ph: 'pH', nitrogen: 'mg/kg', phosphorus: 'mg/kg', potassium: 'mg/kg', organicCarbon: '%', electricalConductivity: 'dS/m' },
    soilType: this.soilType || '',
    notes: this.notes || '',
    reportFile: this.reportFile?.fileName ? {
      originalName: this.reportFile.originalName,
      fileName: this.reportFile.fileName,
      mimeType: this.reportFile.mimeType,
      size: this.reportFile.size,
      uploadedAt: this.reportFile.uploadedAt,
    } : null,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('SoilProfile', soilProfileSchema);
module.exports.SOURCE_TYPES = SOURCE_TYPES;
module.exports.QUALITY_LEVELS = QUALITY_LEVELS;
