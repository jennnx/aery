import { Container } from '@/components/common/container';
import { NewQuizChatContainer } from './new-quiz-chat-container.tsx';

export default function NewQuizPage() {
  return (
    <Container className="flex h-full flex-col pt-8" fullWidth={true} withPadding={false}>
      <NewQuizChatContainer />
    </Container>
  );
}
