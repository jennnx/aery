import { useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useAuthState } from '@/hooks/use-auth-state';
import { useNavigate } from 'react-router';
import { Button } from '@aery/ui/components/button';

export default function NewQuizPage() {
  const navigate = useNavigate();
  const { activeBusinessProfileId } = useAuthState();
  const createMinimalQuiz = useMutation(
    api.quizzes.mutations.createMinimalQuiz
  );

  const handleCreate = async () => {
    const profileId = activeBusinessProfileId as Id<'businessProfiles'> | null;
    if (!profileId) return;
    const quizId = await createMinimalQuiz({
      businessProfileId: profileId,
      title: 'Untitled Quiz',
      quizType: 'diagnostic',
      idea: {
        slot: 'best',
        ideationId: undefined as unknown as Id<'quizIdeations'>,
      },
    });
    navigate(`/quiz/${quizId}/edit`);
  };

  return (
    <div>
      <h1 className="text-xl font-semibold">Create a new quiz</h1>
      <p className="text-muted-foreground mt-2 text-sm">
        This is a temporary shortcut while the onboarding flow evolves.
      </p>
      <div className="mt-4">
        <Button onClick={handleCreate}>Create minimal quiz</Button>
      </div>
    </div>
  );
}
