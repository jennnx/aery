import type { CronManager } from './cron';
// import type { AppBindings } from '../app/types';

/**
 * Register all cron jobs for the application.
 * Called once during app initialization.
 */
export function registerCronJobs(
  cron: CronManager
  // bindings: AppBindings
): void {
  // const { prisma, logger } = bindings;

  // // Example: Clean up expired sessions daily at 2 AM
  // cron.register({
  //   name: 'cleanup-expired-sessions',
  //   schedule: '0 2 * * *',
  //   handler: async () => {
  //     const deleted = await prisma.session.deleteMany({
  //       where: { expiresAt: { lt: new Date() } },
  //     });
  //     logger.info(`Cleaned up ${deleted.count} expired sessions`);
  //   },
  // });

  // // Example: Generate weekly reports every Monday at 9 AM
  // cron.register({
  //   name: 'weekly-reports',
  //   schedule: '0 9 * * 1',
  //   handler: async () => {
  //     // Report generation logic
  //     logger.info('Generated weekly reports');
  //   },
  // });

  // Add more cron jobs here...

  // Start all registered jobs
  cron.start();
  // logger.info('All cron jobs registered and started');
}
