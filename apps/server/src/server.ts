import { serve } from '@hono/node-server';
import { createApp } from './app';
import { createBindings } from './core/app/bindings';
import { loadEnv } from './core/infrastructure/env';
// import ProfileBusinessJob from './modules/business-profile/jobs/profile-business.job';
// import { registerCronJobs } from './core/cron-jobs';

// Load environment variables
const env = loadEnv();

// Prepare dependencies
const bindings = createBindings();

// Start worker service
bindings.worker.start();

// Create Hono app with all dependencies
const { app, routes } = createApp(bindings);
export type AppType = typeof routes;

// Register and start cron jobs
// registerCronJobs(bindings.cron, bindings);

// Start server
const port = env.PORT;

console.log('');
console.log('          🧘✨ zen server');
console.log('');
console.log('    ╭─────────────────────────╮');
console.log('    │  🌸 Starting up...      │');
console.log('    ╰─────────────────────────╯');
console.log('');

serve({
  fetch: app.fetch,
  port,
});

console.log('  ┌──────────────────────────────────────┐');
console.log('  │  🎉 Server is ready!                 │');
console.log('  └──────────────────────────────────────┘');
console.log('');
console.log(`  🌐 Local:   http://localhost:${port}`);
console.log(`  🩺 Health:  http://localhost:${port}/health`);
console.log('');
console.log('  🚀 Ready to serve some zen! ✨');
console.log('');

// const profileJob = new ProfileBusinessJob(bindings);

// await profileJob.dispatch({
//   businessProfileId: 'cmbv5yhv20001itb7zekzpaa4',
//   url: 'https://www.myplatinumfitness.com/',
// });

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n  🌅 Received SIGINT, shutting down gracefully...');

  try {
    await bindings.worker.stop();
    bindings.cron.stop();
    await bindings.prisma.$disconnect();
    await bindings.redis.quit();
    console.log(
      '  ✨ Cron jobs stopped, database and Redis connections closed'
    );
  } catch (error) {
    console.error('L Error during shutdown:', error);
  }

  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n  🌅 Received SIGTERM, shutting down gracefully...');

  try {
    await bindings.worker.stop();
    bindings.cron.stop();
    await bindings.prisma.$disconnect();
    await bindings.redis.quit();
    console.log(
      '  ✨ Cron jobs stopped, database and Redis connections closed'
    );
  } catch (error) {
    console.error('L Error during shutdown:', error);
  }

  process.exit(0);
});
