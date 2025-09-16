import { useParams } from 'react-router';
import type { Id } from '@aery/backend/_generated/dataModel';

export function useQuizId() {
  const params = useParams<Record<'id', string | undefined>>();
  const id = params.id;
  if (!id) {
    throw new Error('Missing quiz id in route');
  }
  return id as Id<'quizzes'>;
}
