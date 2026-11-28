require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const { ensureSeeded } = require('./seed/seedData');

const PORT = process.env.PORT || 5000;

async function start() {
  const dbInfo = await connectDB();
  await ensureSeeded();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] SkillMint API running on http://0.0.0.0:${PORT} (${dbInfo.mode})`);
  });
}

start().catch((err) => {
  console.error('[Startup Failed]', err);
  process.exit(1);
});
