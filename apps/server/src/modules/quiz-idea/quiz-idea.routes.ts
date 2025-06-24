import { NotFoundError } from '$/core/errors';
import { aery } from '$/core/factory';
import { zValidator } from '@hono/zod-validator';
import { AIQuizIdeaService } from './ai-quiz-idea.service';
import { GenerateQuizIdeasRequestSchema } from './quiz-idea.schemas';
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

      // Create services
      const quizIdeaService = new QuizIdeaService(prisma, logger);
      const aiQuizIdeaService = new AIQuizIdeaService(logger);

      // Create generation record first
      const generation = await quizIdeaService.createGeneration(userId, data);

      // Generate ideas via AI
      const ideas = await aiQuizIdeaService.generateIdeas(userId, data);

      // Save ideas to database
      const savedIdeas = await quizIdeaService.saveIdeas(generation.id, ideas);

      return c.json({ ok: true, data: { generation, ideas: savedIdeas } });
    }
  )
  // PUT /quiz-idea/:id - Update
  .put('/:id', async c => {
    const id = c.req.param('id');
    const data = await c.req.json();
    const service = new QuizIdeaService(c.get('prisma'), c.get('logger'));
    const item = await service.update(id, data);

    if (!item) {
      throw new NotFoundError('QuizIdea');
    }

    return c.json({ ok: true, data: item });
  })
  // DELETE /quiz-idea/:id - Delete
  .delete('/:id', async c => {
    const id = c.req.param('id');
    const service = new QuizIdeaService(c.get('prisma'), c.get('logger'));
    await service.delete(id);

    return c.json({ ok: true });
  });

export default quizIdeaRouter;
