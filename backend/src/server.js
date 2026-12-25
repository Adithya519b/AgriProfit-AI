const env = require('./config/env');
const app = require('./app');
const { connectDatabase } = require('./config/db');

async function start() {
  const db = await connectDatabase();
  app.listen(env.port, () => {
    console.log(`[server] AgriProfit backend listening on http://localhost:${env.port}`);
    console.log(`[server] Environment: ${env.nodeEnv}`);
    console.log(`[server] DB mode: ${db.mode}`);
  });
}

start().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
