import { motion } from 'motion/react';
import { useState } from 'react';
import { OnboardingChat } from '@/feature/onboarding/components/onboarding-chat';
import { OnboardingWelcomeSplash } from '@/feature/onboarding/components/onboarding-welcome-splash';

export default function Onboarding() {
  const [chatStarted, setChatStarted] = useState(false);

  return (
    <motion.div className="h-screen">
      {!chatStarted ? (
        <OnboardingWelcomeSplash onStart={() => setChatStarted(true)} />
      ) : (
        <OnboardingChat />
      )}
    </motion.div>
  );
}
