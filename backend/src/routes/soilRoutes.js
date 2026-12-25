const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { uploadSoilReport } = require('../middleware/uploadMiddleware');
const { soilBodyRules, soilIdRule, handleValidation } = require('../validators/soilValidators');
const { createSoilProfile, listSoilProfiles, getSoilProfile, updateSoilProfile, deleteSoilProfile, downloadSoilReport } = require('../controllers/soilController');

const router = express.Router();

function uploadSingleReport(req, res, next) {
  uploadSoilReport.single('report')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, message: 'Report file must be 5 MB or smaller.' });
    }
    return res.status(400).json({ success: false, message: err.message || 'Invalid report file upload.' });
  });
}

router.use(authMiddleware);
router.post('/', uploadSingleReport, soilBodyRules, handleValidation, createSoilProfile);
router.get('/', listSoilProfiles);
router.get('/:id/report', soilIdRule, handleValidation, downloadSoilReport);
router.get('/:id', soilIdRule, handleValidation, getSoilProfile);
router.put('/:id', soilIdRule, uploadSingleReport, soilBodyRules, handleValidation, updateSoilProfile);
router.delete('/:id', soilIdRule, handleValidation, deleteSoilProfile);

module.exports = router;
