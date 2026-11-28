require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { seedAll } = require('./seedData');

async function run() {
  await connectDB();
  const force = process.argv.includes('--force');
  const result = await seedAll({ force });
  console.log('[Seed]', result.skipped ? 'Database already seeded (pass --force to reset).' : 'Seeded SkillMint data successfully.');
  await disconnectDB();
}

run().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
