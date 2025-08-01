import { aery } from '$/core/app/factory';
import type { AppBindings, AppContext } from '$/core/app/types';
import { safe } from '$/core/infrastructure/safe';
import { zValidator } from '@hono/zod-validator';
import type { Hono } from 'hono';
import { ChatService } from './chat.service';
import { persistMessageInputSchema } from './message.schemas';
import {
  CreateQuizFromIdeaRequestSchema,
  UpdateQuizRequestSchema,
} from './quiz.schemas';
import { QuizService } from './quiz.service';

type QuizRouterContext = {
  Bindings: AppBindings;
  Variables: AppContext['Variables'] & {
    service: QuizService;
    chatService: ChatService;
  };
};

const quizRouter = (aery() as unknown as Hono<QuizRouterContext>)
  .use('*', async (c, next) => {
    const chatService = new ChatService(
      c.get('prisma'),
      c.get('logger'),
      c.get('llms'),
      c.get('user'),
      c.get('activeBusinessProfileId')
    );
    c.set('chatService', chatService);
    c.set(
      'service',
      new QuizService(
        c.get('prisma'),
        c.get('logger'),
        c.get('user'),
        c.get('activeBusinessProfileId'),
        chatService
      )
    );
    await next();
  })
  // GET /quiz - List all quizzes
  .get('/', async c => {
    const service = c.get('service');
    const quizzes = await service.list();

    return c.json({ ok: true, data: quizzes });
  })
  .get('/:id/chat', async c => {
    const id = c.req.param('id');
    const chatService = c.get('chatService');

    const chat = await chatService.getActiveChat(id);
    const history = await chatService.loadHistory(chat.id);

    return c.json({
      ok: true,
      data: {
        chat,
        messages: history,
      },
    });
  })
  // GET /quiz/:id - Get one quiz
  .get('/:id', async c => {
    const id = c.req.param('id');
    const service = c.get('service');
    const quiz = await service.findById(id);

    return c.json({ ok: true, data: quiz });
  })
  // POST /quiz - Create a quiz from a quiz idea
  .post('/', zValidator('json', CreateQuizFromIdeaRequestSchema), async c => {
    const data = c.req.valid('json');
    const service = c.get('service');
    const quiz = await service.create(data.quizIdeaId);

    return c.json({ ok: true, data: quiz });
  })
  .put('/:id', zValidator('json', UpdateQuizRequestSchema), async c => {
    const data = c.req.valid('json');
    const service = c.get('service');
    const originalQuiz = await service.findById(c.req.param('id'));
    const quiz = await service.update(c.req.param('id'), data);
    /**
     * If there is a change in quiz settings, we need to add a new system message
     * to the chat history. Delta computation failures should not affect the quiz update response.
     */
    const [deltaOk, deltaResult] = await safe(
      service.computeAndPersistChatDeltas(originalQuiz, data)
    );
    if (!deltaOk) {
      c.get('logger').error(
        'Failed to compute chat deltas',
        deltaResult.message
      );
    }
    return c.json({
      ok: true,
      data: {
        quiz,
        deltaMessage: deltaOk ? deltaResult : null,
      },
    });
  })
  // POST /quiz/:id/chat - Stream chat response
  // TODO: Eventually, we'll add support for files + images
  .post('/:id/chat', zValidator('json', persistMessageInputSchema), async c => {
    const quizId = c.req.param('id');
    const message = c.req.valid('json');

    const chatService = c.get('chatService');

    return await chatService.streamResponse(quizId, message, c.req.raw.signal);
  });

export default quizRouter;
