import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { NewProfileChatContainer } from './new-profile-chat-container';

export default function NewProfilePage() {
  return (
    <UniversalMainPadding>
      <div>
        <h1 className="text-xl font-semibold">New Profile</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Create a business profile to use across your quizzes.
        </p>
        <div className="mt-6">
          <NewProfileChatContainer />
        </div>
      </div>
    </UniversalMainPadding>
  );
}
