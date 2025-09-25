import { NewProfileChatContainer } from './new-profile-chat-container';
import { Container } from '@/components/common/container';

export default function NewProfilePage() {
  return (
    <Container
      className="flex h-full flex-col pt-8"
      fullWidth
      withPadding={false}
    >
      <div className="flex h-full flex-col">
        <div className="flex-shrink-0 px-2 md:px-4 lg:px-6 xl:px-8">
          <h1 className="text-xl font-semibold">New Profile</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Create a business profile to use across your quizzes.
          </p>
        </div>
        <div className="mt-6 h-full flex-1">
          <NewProfileChatContainer />
        </div>
      </div>
    </Container>
  );
}
