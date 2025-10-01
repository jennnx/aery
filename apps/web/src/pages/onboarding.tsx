import { useState } from 'react';
import { OnboardingWelcomeSplash } from '@/feature/onboarding/components/onboarding-welcome-splash';
import { OnboardingChat } from '@/feature/onboarding/components/onboarding-chat';
import { motion } from 'motion/react';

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
