import { randomUUID } from 'node:crypto';
import { aery } from '$/core/factory';
import { zValidator } from '@hono/zod-validator';
import { GenerateQuizIdeasRequestSchema } from './quiz-idea.schemas';

// ---- In-memory data store -------------------------------------------

interface QuizIdea {
  id: string;
  title: string;
  userGoal?: string;
  archetype: string;
  subtype: string;
  recommendedScore: number;
  justification?: string;
  targetAudience?: string;
  businessProfileId: string;
}

interface QuizIdeaGeneration {
  id: string;
  campaignGoal?: string | null;
  generatedAt: string;
  businessProfileId: string;
  quizIdeas: QuizIdea[];
}

// VERY simple in-memory store – persisted only for server uptime.
const generations: QuizIdeaGeneration[] = [];

// Helper to create mock ideas
function createMockIdea(
  idx: number,
  businessProfileId: string,
  userGoal?: string
): QuizIdea {
  return {
    id: randomUUID(),
    title: `Quiz Idea #${idx + 1}`,
    userGoal,
    archetype: 'DIAGNOSTIC_ASSESSMENT',
    subtype: 'KNOWLEDGE_TEST',
    recommendedScore: 0.8 + Math.random() * 0.2, // 0.8-1.0 range
    justification: 'Because this would greatly engage your audience.',
    targetAudience: 'Prospective customers',
    businessProfileId,
  };
}

const quizIdeaRouter = aery()
  // -------------------------------------------------------------------
  // GET /quiz-idea - list all ideas across generations (flattened)
  .get('/', c => {
    const allIdeas = generations.flatMap(g => g.quizIdeas);
    return c.json({ ok: true, data: allIdeas });
  })
  // -------------------------------------------------------------------
  // GET /quiz-idea/generations – list generations (lightweight)
  .get('/generations', c => {
    // In a real implementation we would scope by user – omitted for stub.
    return c.json({ ok: true, data: generations });
  })
  // -------------------------------------------------------------------
  // GET /quiz-idea/generations/:id – single generation with ideas
  .get('/generations/:id', c => {
    const id = c.req.param('id');
    const generation = generations.find(g => g.id === id);
    if (!generation) {
      return c.json(
        {
          ok: false,
          error: { code: 'NOT_FOUND', message: 'Generation not found' },
        },
        404
      );
    }
    return c.json({ ok: true, data: generation });
  })
  // -------------------------------------------------------------------
  // POST /quiz-idea/generate – create a generation w/ mock ideas
  .post(
    '/generate',
    zValidator('json', GenerateQuizIdeasRequestSchema),
    async c => {
      const data = c.req.valid('json');

      const ideasCount = Math.floor(Math.random() * 3) + 4; // 4-6 ideas
      const ideas: QuizIdea[] = Array.from({ length: ideasCount }, (_, idx) =>
        createMockIdea(idx, data.businessProfileId, data.userGoal)
      );

      const generation: QuizIdeaGeneration = {
        id: randomUUID(),
        campaignGoal: data.userGoal ?? null,
        generatedAt: new Date().toISOString(),
        businessProfileId: data.businessProfileId,
        quizIdeas: ideas,
      };

      generations.push(generation);

      return c.json({ ok: true, data: { generation, ideas } });
    }
  );

export default quizIdeaRouter;
