const express = require('express');
const { getDatabaseStatus } = require('../config/db');
const env = require('../config/env');

const router = express.Router();

router.get('/', (req, res) => {
  const db = getDatabaseStatus();
  res.json({
    success: true,
    service: 'agriprofit-backend',
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: env.nodeEnv,
    uptimeSeconds: Math.round(process.uptime()),
    database: db,
    mlServiceUrl: env.mlServiceUrl,
  });
});

module.exports = router;
