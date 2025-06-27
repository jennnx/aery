import { NotFoundError } from '$/core/infrastructure/errors';
import { aery } from '$/core/app/factory';
import type { AppBindings, AppContext } from '$/core/app/types';
import { zValidator } from '@hono/zod-validator';
import type { Hono } from 'hono';
import { AIQuizIdeaService } from './ai-quiz-idea.service';
import { GenerateQuizIdeasRequestSchema } from './quiz-idea.schemas';
import { QuizIdeaService } from './quiz-idea.service';

type QuizIdeaRouterContext = {
  Bindings: AppBindings;
  Variables: AppContext['Variables'] & {
    service: QuizIdeaService;
  };
};

const quizIdeaRouter = (aery() as unknown as Hono<QuizIdeaRouterContext>)
  .use('*', async (c, next) => {
    c.set(
      'service',
      new QuizIdeaService(
        c.get('prisma'),
        c.get('logger'),
        c.get('user'),
        c.get('activeBusinessProfileId')
      )
    );
    await next();
  })
  // GET /quiz-idea - List all
  .get('/', async c => {
    const service = c.get('service');
    const items = await service.findAll();

    return c.json({ ok: true, data: items });
  })
  // GET /quiz-idea/generations - List generations
  // NOTE: This route has to come before the :id route, otherwise the :id route will match this route
  .get('/generations', async c => {
    const userId = c.get('user').id;
    const service = c.get('service');
    const generations = await service.findGenerations(userId);

    return c.json({ ok: true, data: generations });
  })
  // GET /quiz-idea/:id - Get one
  .get('/:id', async c => {
    const id = c.req.param('id');
    const service = c.get('service');
    const item = await service.findById(id);

    if (!item) {
      throw new NotFoundError('QuizIdea');
    }

    return c.json({ ok: true, data: item });
  })
  // GET /quiz-idea/generations/:id - Get specific generation
  .get('/generations/:id', async c => {
    const id = c.req.param('id');
    const service = c.get('service');
    const generation = await service.findGenerationById(id);

    if (!generation) {
      throw new NotFoundError('QuizIdeaGeneration');
    }

    return c.json({ ok: true, data: generation });
  })
  // POST /quiz-idea/generate - Generate quiz ideas
  .post(
    '/generate',
    zValidator('json', GenerateQuizIdeasRequestSchema),
    async c => {
      const data = c.req.valid('json');
      const userId = c.get('user').id;
      const logger = c.get('logger');
      const prisma = c.get('prisma');
      const llms = c.get('llms');

      const aiQuizIdeaService = new AIQuizIdeaService(prisma, logger, llms);
      const generation = await aiQuizIdeaService.generateIdeas(userId, data);

      return c.json({ ok: true, data: generation });
    }
  )
  // DELETE /quiz-idea/:id - Delete
  .delete('/:id', async c => {
    const id = c.req.param('id');
    const service = c.get('service');
    const deleted = await service.delete(id);

    if (!deleted) {
      throw new NotFoundError('QuizIdea');
    }

    return c.json({ ok: true });
  });

export default quizIdeaRouter;
