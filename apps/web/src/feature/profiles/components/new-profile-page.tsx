import { Container } from '@/components/common/container';
import { NewProfileChatContainer } from './new-profile-chat-container';

export default function NewProfilePage() {
  return (
    <Container
      className="flex h-full flex-col pt-8"
      fullWidth
      withPadding={false}
    >
      <div className="h-full flex-1">
        <NewProfileChatContainer />
      </div>
    </Container>
  );
}
