require('dotenv').config();
const mongoose = require('mongoose');
const { connectDatabase } = require('../config/db');
const Crop = require('../models/Crop');
const crops = require('./crops.seed');

async function run() {
  await connectDatabase();
  if (mongoose.connection.readyState !== 1) {
    console.error('Database not connected. Set MONGODB_URI and ensure MongoDB is running.');
    process.exit(1);
  }

  let upserted = 0;
  for (const crop of crops) {
    const res = await Crop.updateOne(
      { name: crop.name },
      { $set: { ...crop, isActive: true } },
      { upsert: true }
    );
    if (res.upsertedCount || res.modifiedCount || res.matchedCount) upserted++;
  }

  const total = await Crop.countDocuments();
  console.log(`Seeded crops. Processed: ${crops.length}. Total crops in DB: ${total}.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
