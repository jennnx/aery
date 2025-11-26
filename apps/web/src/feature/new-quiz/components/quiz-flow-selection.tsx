import { Button } from '@aery/ui/components/button';
import { LightRays } from '@aery/ui/components/light-rays';
import { ArrowRight, Check, Lightbulb, Sparkles } from 'lucide-react';
import { useState } from 'react';

export type QuizFlow = 'hasIdea' | 'noIdea';

type QuizFlowSelectionProps = {
  onSelect: (flow: QuizFlow) => void;
};

const GREETING_MESSAGES = [
  "Hey, let's get your new quiz rolling!",
  'Hey there! Ready to create your new quiz?',
  "Hi! Let's start building your quiz.",
  'Hello! Time to get your quiz creation started.',
  "Hey! Let's kick off your new quiz.",
  'Hi there! Ready to build your quiz?',
  "Hello! Let's get your quiz rolling.",
  'Hey! Time to create your new quiz.',
] as const;

function getRandomGreeting(): string {
  return (
    GREETING_MESSAGES[Math.floor(Math.random() * GREETING_MESSAGES.length)] ?? GREETING_MESSAGES[0]
  );
}

type FlowCardProps = {
  icon: React.ReactNode;
  title: string;
  description: string;
  selected: boolean;
  onClick: () => void;
};

function FlowCard({ icon, title, description, selected, onClick }: FlowCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex w-full flex-col items-start gap-3 rounded-xl border-2 p-6 text-left transition-all duration-200 sm:w-80 ${
        selected
          ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
          : 'border-border bg-card hover:border-primary/50 hover:bg-accent/50'
      }`}
    >
      <div
        className={`flex size-12 items-center justify-center rounded-lg transition-colors ${
          selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'
        }`}
      >
        {icon}
      </div>
      <div className="space-y-1">
        <h3 className="text-foreground text-lg font-semibold">{title}</h3>
        <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
      </div>
      {/* Radio indicator */}
      <div
        className={`absolute right-4 top-4 flex size-5 items-center justify-center rounded-full border-2 transition-all ${
          selected
            ? 'border-primary bg-primary'
            : 'border-muted-foreground/30 group-hover:border-primary/50'
        }`}
      >
        {selected && <Check className="size-3 text-primary-foreground" strokeWidth={3} />}
      </div>
    </button>
  );
}

export function QuizFlowSelection({ onSelect }: QuizFlowSelectionProps) {
  const [greeting] = useState(() => getRandomGreeting());
  const [selectedFlow, setSelectedFlow] = useState<QuizFlow>('noIdea');

  const handleStart = () => {
    onSelect(selectedFlow);
  };

  return (
    <div className="relative flex h-full flex-col items-center justify-center">
      <LightRays />
      <div className="relative z-10 mx-auto max-w-3xl px-4 text-center">
        <div className="mb-10">
          <img src="/aery_logo.webp" alt="Aery" className="mx-auto mb-6 h-16 w-16" />
          <h1 className="text-foreground text-2xl font-semibold tracking-tight sm:text-3xl">
            {greeting}
          </h1>
          <p className="text-muted-foreground mt-3 text-base">
            First question — do you already have a specific quiz idea in mind?
          </p>
        </div>

        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <FlowCard
            icon={<Sparkles className="size-6" />}
            title="No, help me brainstorm"
            description="Aery will use research-backed insights about your business to generate tailored quiz concepts that convert."
            selected={selectedFlow === 'noIdea'}
            onClick={() => setSelectedFlow('noIdea')}
          />
          <FlowCard
            icon={<Lightbulb className="size-6" />}
            title="Yes, I have an idea"
            description="We'll help you refine your concept and build the perfect quiz to achieve your goals."
            selected={selectedFlow === 'hasIdea'}
            onClick={() => setSelectedFlow('hasIdea')}
          />
        </div>

        <div className="mt-8">
          <Button size="lg" onClick={handleStart} className="gap-2 px-8 text-base">
            Get Started
            <ArrowRight className="size-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
