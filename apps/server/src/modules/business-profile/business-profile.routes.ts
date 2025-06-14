import { AppError, NotFoundError } from '$/core/errors';
import { aery } from '$/core/factory';
import type { AppBindings, AppContext } from '$/core/types';
import { zValidator } from '@hono/zod-validator';
import type { Hono } from 'hono';
import {
  CreateBusinessProfileRequestSchema,
  UpdateBusinessProfileRequestSchema,
  ValidateUrlRequestSchema,
} from './business-profile.schemas';
import { BusinessProfileService } from './business-profile.service';
import { businessCategories } from './business-profile.constants';

type BusinessProfileRouterContext = {
  Bindings: AppBindings;
  Variables: AppContext['Variables'] & {
    businessProfileService: BusinessProfileService;
  };
};

const businessProfileRouter = (
  aery() as unknown as Hono<BusinessProfileRouterContext>
)
  .use('*', async (c, next) => {
    c.set(
      'businessProfileService',
      new BusinessProfileService(
        c.get('prisma'),
        c.get('logger'),
        c.get('redis')
      )
    );
    await next();
  })
  // GET /business-profile - List all
  .get('/', async c => {
    const service = c.get('businessProfileService');
    const items = await service.findAll(c.get('user').id);

    return c.json({ ok: true, data: items });
  })
  // GET /business-profile/categories - List of categories
  // NOTE: This MUST come before the /:id route, otherwise the route will be shadowed
  .get('/categories', async c => {
    return c.json({ ok: true, data: businessCategories } as const);
  })
  // GET /business-profile/:id/profiling-status - Profiling progress
  .get('/:id/profiling-status', async c => {
    const id = c.req.param('id');
    const service = c.get('businessProfileService');
    const result = await service.getProfilingStatus(c.get('user').id, id);

    return c.json({ ok: true, data: result });
  })
  // GET /business-profile/:id - Get one
  .get('/:id', async c => {
    const id = c.req.param('id');
    const service = c.get('businessProfileService');
    const item = await service.findById(c.get('user').id, id);

    if (!item) {
      return AppError.toResponse(c, new NotFoundError('BusinessProfile'));
    }

    return c.json({ ok: true, data: item });
  })
  // POST /business-profile - Create
  .post(
    '/',
    zValidator('json', CreateBusinessProfileRequestSchema),
    async c => {
      const data = c.req.valid('json');
      const service = c.get('businessProfileService');
      const item = await service.create(c.get('user').id, data);

      return c.json({ ok: true, data: item }, 201);
    }
  )
  // PUT /business-profile/:id - Update
  .put(
    '/:id',
    zValidator('json', UpdateBusinessProfileRequestSchema),
    async c => {
      const id = c.req.param('id');
      const data = c.req.valid('json');
      const service = c.get('businessProfileService');
      const item = await service.update(c.get('user').id, id, data);

      if (!item) {
        return AppError.toResponse(c, new NotFoundError('BusinessProfile'));
      }

      return c.json({ ok: true, data: item });
    }
  )
  // DELETE /business-profile/:id - Delete
  .delete('/:id', async c => {
    const id = c.req.param('id');
    const service = c.get('businessProfileService');
    await service.delete(c.get('user').id, id);

    return c.json({ ok: true });
  })
  // POST /business-profile/:id/set-active - Set active profile
  .post('/:id/set-active', async c => {
    const id = c.req.param('id');
    const service = c.get('businessProfileService');
    await service.setActive(c.get('sessionId'), c.get('user').id, id);

    return c.json({ ok: true });
  })
  // POST /business-profile/verify-url - Verify a URL
  .post(
    '/verify-url',
    zValidator('json', ValidateUrlRequestSchema),
    async c => {
      const { url } = c.req.valid('json');
      const result = await BusinessProfileService.verifyUrl(url);

      return c.json({ ok: true, data: result });
    }
  );

export default businessProfileRouter;
