const Farm = require('../models/Farm');

function toFarmPayload(body, ownerId) {
  return {
    owner: ownerId,
    name: body.name.trim(),
    area: { value: Number(body.areaValue), unit: body.areaUnit || 'acre' },
    irrigationType: body.irrigationType,
    irrigationAvailability: body.irrigationAvailability,
    farmingType: body.farmingType,
    location: { type: 'Point', coordinates: [Number(body.longitude), Number(body.latitude)] },
    locationSource: body.locationSource || 'map',
    addressNote: (body.addressNote || '').trim(),
  };
}

async function createFarm(req, res, next) {
  try {
    const farm = await Farm.create(toFarmPayload(req.body, req.user._id));
    return res.status(201).json({ success: true, message: 'Farm created successfully.', farm: farm.toSafeObject() });
  } catch (err) { next(err); }
}

async function listFarms(req, res, next) {
  try {
    const farms = await Farm.find({ owner: req.user._id }).sort({ createdAt: -1 });
    return res.json({ success: true, count: farms.length, farms: farms.map((f) => f.toSafeObject()) });
  } catch (err) { next(err); }
}

async function getFarm(req, res, next) {
  try {
    const farm = await Farm.findOne({ _id: req.params.id, owner: req.user._id });
    if (!farm) return res.status(404).json({ success: false, message: 'Farm not found.' });
    return res.json({ success: true, farm: farm.toSafeObject() });
  } catch (err) { next(err); }
}

async function updateFarm(req, res, next) {
  try {
    const farm = await Farm.findOne({ _id: req.params.id, owner: req.user._id });
    if (!farm) return res.status(404).json({ success: false, message: 'Farm not found.' });
    const payload = toFarmPayload(req.body, req.user._id);
    farm.name = payload.name;
    farm.area = payload.area;
    farm.irrigationType = payload.irrigationType;
    farm.irrigationAvailability = payload.irrigationAvailability;
    farm.farmingType = payload.farmingType;
    farm.location = payload.location;
    farm.locationSource = payload.locationSource;
    farm.addressNote = payload.addressNote;
    await farm.save();
    return res.json({ success: true, message: 'Farm updated successfully.', farm: farm.toSafeObject() });
  } catch (err) { next(err); }
}

async function deleteFarm(req, res, next) {
  try {
    const farm = await Farm.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!farm) return res.status(404).json({ success: false, message: 'Farm not found.' });
    return res.json({ success: true, message: 'Farm deleted successfully.' });
  } catch (err) { next(err); }
}

module.exports = { createFarm, listFarms, getFarm, updateFarm, deleteFarm };
