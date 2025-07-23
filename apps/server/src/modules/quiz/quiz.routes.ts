import { aery } from '$/core/app/factory';
import type { AppBindings, AppContext } from '$/core/app/types';
import { safe } from '$/core/infrastructure/safe';
import { zValidator } from '@hono/zod-validator';
import type { Hono } from 'hono';
import { stream } from 'hono/streaming';
import { ChatStreamRequestSchema } from './chat.schemas';
import { ChatService } from './chat.service';
import {
  CreateQuizFromIdeaRequestSchema,
  UpdateQuizRequestSchema,
} from './quiz.schemas';
import { QuizService } from './quiz.service';

type QuizRouterContext = {
  Bindings: AppBindings;
  Variables: AppContext['Variables'] & {
    service: QuizService;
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
    const quiz = await service.update(c.req.param('id'), data);
    /**
     * If there is a change in quiz settings, we need to add a new system message
     * to the chat history. Delta computation failures should not affect the quiz update response.
     */
    const [deltaOk, deltaError] = await safe(
      service.computeAndPersistChatDeltas(c.req.param('id'), data)
    );
    if (!deltaOk) {
      c.get('logger').error('Failed to compute chat deltas', deltaError);
    }
    return c.json({ ok: true, data: quiz });
  })
  // POST /quiz/:id/chat - Stream chat response
  .post('/:id/chat', zValidator('json', ChatStreamRequestSchema), async c => {
    const quizId = c.req.param('id');
    const { message } = c.req.valid('json');

    // Get ChatService instance
    const chatService = new ChatService(
      c.get('prisma'),
      c.get('logger'),
      c.get('llms'),
      c.get('user'),
      c.get('activeBusinessProfileId')
    );

    // Get the text stream from ChatService
    const textStream = await chatService.streamResponse(quizId, message);

    // Set header for AI SDK compatibility
    c.header('X-Vercel-AI-Data-Stream', 'v1');
    c.header('Content-Type', 'text/plain; charset=utf-8');

    // Stream the response using Hono's stream helper - exact pattern from AI SDK docs
    return stream(c, stream => stream.pipe(textStream));
  });

export default quizRouter;
