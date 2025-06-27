import { aery } from '$/core/app/factory';
import { HealthService } from './health.service';

const healthRouter = aery().get('/', async c => {
  const healthService = new HealthService(c.get('prisma'), c.get('redis'));
  const health = await healthService.getHealth();
  return c.json(health);
});

export default healthRouter;
