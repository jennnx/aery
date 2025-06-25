import { NotFoundError } from '$/core/errors';
import { aery } from '$/core/factory';
import { zValidator } from '@hono/zod-validator';
import { AIQuizIdeaService } from './ai-quiz-idea.service';
import {
  GenerateQuizIdeasRequestSchema,
  UpdateQuizIdeaRequestSchema,
} from './quiz-idea.schemas';
import { QuizIdeaService } from './quiz-idea.service';

const quizIdeaRouter = aery()
  // GET /quiz-idea - List all
  .get('/', async c => {
    const service = new QuizIdeaService(c.get('prisma'), c.get('logger'));
    const items = await service.findAll();

    return c.json({ ok: true, data: items });
  })
  // GET /quiz-idea/generations - List generations
  // NOTE: This route has to come before the :id route, otherwise the :id route will match this route
  .get('/generations', async c => {
    const userId = c.get('user').id;
    const service = new QuizIdeaService(c.get('prisma'), c.get('logger'));
    const generations = await service.findGenerations(userId);

    return c.json({ ok: true, data: generations });
  })
  // GET /quiz-idea/:id - Get one
  .get('/:id', async c => {
    const id = c.req.param('id');
    const service = new QuizIdeaService(c.get('prisma'), c.get('logger'));
    const item = await service.findById(id);

    if (!item) {
      throw new NotFoundError('QuizIdea');
    }

    return c.json({ ok: true, data: item });
  })
  // GET /quiz-idea/generations/:id - Get specific generation
  .get('/generations/:id', async c => {
    const id = c.req.param('id');
    const service = new QuizIdeaService(c.get('prisma'), c.get('logger'));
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
  // PUT /quiz-idea/:id - Update
  .put('/:id', zValidator('json', UpdateQuizIdeaRequestSchema), async c => {
    const id = c.req.param('id');
    const data = c.req.valid('json');
    const userId = c.get('user').id;
    const service = new QuizIdeaService(c.get('prisma'), c.get('logger'));
    const item = await service.update(id, data, userId);

    if (!item) {
      throw new NotFoundError('QuizIdea');
    }

    return c.json({ ok: true, data: item });
  })
  // DELETE /quiz-idea/:id - Delete
  .delete('/:id', async c => {
    const id = c.req.param('id');
    const userId = c.get('user').id;
    const service = new QuizIdeaService(c.get('prisma'), c.get('logger'));
    const deleted = await service.delete(id, userId);

    if (!deleted) {
      throw new NotFoundError('QuizIdea');
    }

    return c.json({ ok: true });
  });

export default quizIdeaRouter;
