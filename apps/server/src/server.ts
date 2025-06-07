import { serve } from '@hono/node-server';
import { createApp } from './app';
import { createBindings } from './core/bindings';
import { loadEnv } from './core/env';

// Load environment variables
const env = loadEnv();

// Create app dependencies
const bindings = createBindings();

// Create Hono app with all dependencies
const app = createApp(bindings);

// Start server
const port = env.PORT || 3000;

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

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n  🌅 Received SIGINT, shutting down gracefully...');

  try {
    await bindings.prisma.$disconnect();
    await bindings.redis.quit();
    console.log('  ✨ Database and Redis connections closed');
  } catch (error) {
    console.error('L Error during shutdown:', error);
  }

  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n  🌅 Received SIGTERM, shutting down gracefully...');

  try {
    await bindings.prisma.$disconnect();
    await bindings.redis.quit();
    console.log('  ✨ Database and Redis connections closed');
  } catch (error) {
    console.error('L Error during shutdown:', error);
  }

  process.exit(0);
});
