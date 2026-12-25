const fs = require('fs');
const path = require('path');
const SoilProfile = require('../models/SoilProfile');
const Farm = require('../models/Farm');
const { uploadDir } = require('../middleware/uploadMiddleware');

function pickNumber(v) {
  if (v === '' || v === undefined || v === null) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function buildPayload(body, ownerId, farmId) {
  return {
    owner: ownerId,
    farm: farmId,
    sampleDate: body.sampleDate || undefined,
    sourceType: body.sourceType,
    qualityLevel: body.qualityLevel,
    ph: pickNumber(body.ph),
    nitrogen: pickNumber(body.nitrogen),
    phosphorus: pickNumber(body.phosphorus),
    potassium: pickNumber(body.potassium),
    organicCarbon: pickNumber(body.organicCarbon),
    electricalConductivity: pickNumber(body.electricalConductivity),
    soilType: (body.soilType || '').trim(),
    notes: (body.notes || '').trim(),
  };
}

async function assertFarmOwnership(farmId, ownerId) {
  return Farm.findOne({ _id: farmId, owner: ownerId });
}

function fileData(file) {
  if (!file) return undefined;
  return {
    originalName: file.originalname,
    fileName: file.filename,
    mimeType: file.mimetype,
    size: file.size,
    uploadedAt: new Date(),
  };
}

function removeFile(fileName) {
  if (!fileName) return;
  const oldPath = path.join(uploadDir, fileName);
  fs.promises.unlink(oldPath).catch(() => {});
}

async function createSoilProfile(req, res, next) {
  try {
    const farm = await assertFarmOwnership(req.body.farmId, req.user._id);
    if (!farm) return res.status(404).json({ success: false, message: 'Farm not found for this account.' });

    const payload = buildPayload(req.body, req.user._id, farm._id);
    const report = fileData(req.file);
    if (report) payload.reportFile = report;
    const doc = await SoilProfile.create(payload);
    return res.status(201).json({ success: true, message: 'Soil profile saved.', soilProfile: doc.toSafeObject() });
  } catch (err) { next(err); }
}

async function listSoilProfiles(req, res, next) {
  try {
    const filter = { owner: req.user._id };
    if (req.query.farmId) {
      const farm = await assertFarmOwnership(req.query.farmId, req.user._id);
      if (!farm) return res.status(404).json({ success: false, message: 'Farm not found for this account.' });
      filter.farm = farm._id;
    }
    const profiles = await SoilProfile.find(filter).sort({ createdAt: -1 }).populate('farm', 'name');
    const data = profiles.map((p) => {
      const obj = p.toSafeObject();
      obj.farmName = p.farm?.name || '';
      obj.farm = p.farm?._id || p.farm;
      return obj;
    });
    return res.json({ success: true, count: data.length, soilProfiles: data });
  } catch (err) { next(err); }
}

async function getSoilProfile(req, res, next) {
  try {
    const profile = await SoilProfile.findOne({ _id: req.params.id, owner: req.user._id }).populate('farm', 'name');
    if (!profile) return res.status(404).json({ success: false, message: 'Soil profile not found.' });
    const obj = profile.toSafeObject();
    obj.farmName = profile.farm?.name || '';
    obj.farm = profile.farm?._id || profile.farm;
    return res.json({ success: true, soilProfile: obj });
  } catch (err) { next(err); }
}

async function updateSoilProfile(req, res, next) {
  try {
    const profile = await SoilProfile.findOne({ _id: req.params.id, owner: req.user._id });
    if (!profile) return res.status(404).json({ success: false, message: 'Soil profile not found.' });

    const farm = await assertFarmOwnership(req.body.farmId, req.user._id);
    if (!farm) return res.status(404).json({ success: false, message: 'Farm not found for this account.' });

    const payload = buildPayload(req.body, req.user._id, farm._id);
    const report = fileData(req.file);
    if (report) {
      removeFile(profile.reportFile?.fileName);
      payload.reportFile = report;
    }
    Object.assign(profile, payload);
    const saved = typeof profile.save === 'function' ? await profile.save() : profile;
    const out = (saved && typeof saved.toSafeObject === 'function') ? saved : profile;
    return res.json({ success: true, message: 'Soil profile updated.', soilProfile: out.toSafeObject() });
  } catch (err) { next(err); }
}

async function deleteSoilProfile(req, res, next) {
  try {
    const profile = await SoilProfile.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!profile) return res.status(404).json({ success: false, message: 'Soil profile not found.' });
    removeFile(profile.reportFile?.fileName);
    return res.json({ success: true, message: 'Soil profile deleted.' });
  } catch (err) { next(err); }
}

async function downloadSoilReport(req, res, next) {
  try {
    const profile = await SoilProfile.findOne({ _id: req.params.id, owner: req.user._id });
    if (!profile || !profile.reportFile?.fileName) return res.status(404).json({ success: false, message: 'Report file not found.' });
    const filePath = path.join(uploadDir, profile.reportFile.fileName);
    if (!fs.existsSync(filePath)) return res.status(404).json({ success: false, message: 'Report file not found on server.' });
    return res.download(filePath, profile.reportFile.originalName || 'soil-report');
  } catch (err) { next(err); }
}

module.exports = { createSoilProfile, listSoilProfiles, getSoilProfile, updateSoilProfile, deleteSoilProfile, downloadSoilReport };
