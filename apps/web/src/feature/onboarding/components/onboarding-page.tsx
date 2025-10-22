import { motion } from 'motion/react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { OnboardingChat } from '@/feature/onboarding/components/onboarding-chat';
import { OnboardingWelcomeSplash } from '@/feature/onboarding/components/onboarding-welcome-splash';

export default function Onboarding() {
  const [chatStarted, setChatStarted] = useState(false);
  const [searchParams] = useSearchParams();
  const isTestMode = searchParams.get('testMode') === 'true';

  return (
    <motion.div className="h-screen">
      {chatStarted ? (
        <OnboardingChat testMode={isTestMode} />
      ) : (
        <OnboardingWelcomeSplash testMode={isTestMode} onStart={() => setChatStarted(true)} />
      )}
    </motion.div>
  );
}
