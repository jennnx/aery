import { useState } from 'react';
import { OnboardingWelcomeSplash } from '@/components/onboarding/onboarding-welcome-splash';
import { OnboardingChat } from '@/components/onboarding/onboarding-chat';
import { AnimatePresence } from 'motion/react';

export default function Onboarding() {
  const [chatStarted, setChatStarted] = useState(false);

  return (
    <AnimatePresence mode="wait">
      {!chatStarted ? (
        <OnboardingWelcomeSplash onStart={() => setChatStarted(true)} />
      ) : (
        <OnboardingChat />
      )}
    </AnimatePresence>
  );
}
