import { aery } from '$/core/factory';
import assert from 'node:assert';
import { HealthService } from './health.service';

export const healthRouter = aery();

healthRouter.get('/', async c => {
  const healthService = new HealthService(c.get('prisma'), c.get('redis'));
  const health = await healthService.getHealth();
  assert(health.pg, 'PG health not found');
  assert(health.redis, 'Redis health not found');
  return c.json(health);
});
