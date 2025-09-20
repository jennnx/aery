import { Container } from '@/components/common/container';
import { NewQuizChatContainer } from '@/components/new-quiz/new-quiz-chat-container';

export default function NewQuizPage() {
  return (
    <Container
      className="flex h-full flex-col pt-8 md:pt-16 lg:pt-20"
      fullWidth
      withPadding={false}
    >
      <NewQuizChatContainer />
    </Container>
  );
}
