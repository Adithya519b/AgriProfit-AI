const Crop = require('../models/Crop');

async function listCrops(req, res, next) {
  try {
    const filter = {};
    if (req.query.category) filter.category = String(req.query.category).toLowerCase();
    if (req.query.season) filter.seasons = String(req.query.season).toLowerCase();
    if (req.query.active !== 'false') filter.isActive = true;
    const crops = await Crop.find(filter).sort({ name: 1 });
    return res.json({ success: true, count: crops.length, crops: crops.map(c => c.toSafeObject()) });
  } catch (err) { next(err); }
}

async function getCrop(req, res, next) {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) return res.status(404).json({ success: false, message: 'Crop not found.' });
    return res.json({ success: true, crop: crop.toSafeObject() });
  } catch (err) { next(err); }
}

module.exports = { listCrops, getCrop };
