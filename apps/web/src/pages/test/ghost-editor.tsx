import { GhostEditor } from '@aery/quiz-ui/components/ghost-editor';
import { Button } from '@aery/ui/components/button';
import { useEffect, useRef, useState } from 'react';

const SAMPLE_MDX = `# Your DevOps Performance Report

Based on your inputs, your team is performing at an **Elite** level.

## Key Strengths

*   **Deployment Frequency**: You deploy on demand, which is a hallmark of high-performing teams.
*   **Lead Time**: Your changes go from commit to production in less than one hour.
*   **Failure Rate**: Less than 5% of your changes require hotfixes.

## Recommended Next Steps

<Callout variant="success">
  Keep up the great work! Your metrics suggest you have a mature CI/CD pipeline.
</Callout>

1.  **Optimize for Scale**: Consider how your current practices will hold up as the team doubles in size.
2.  **Share Knowledge**: internal workshops can help other teams adopt your practices.
3.  **Experiment**: With such a stable base, you can afford to take risks on new technologies.

## Tools to Consider

-   **Linear**: For issue tracking that keeps up with your speed.
-   **Vercel**: For instant deployments and previews.
-   **Turso**: For edge-compatible databases.

> "Speed is the ultimate competitive advantage." - Anon

Thank you for taking the assessment. We hope this report helps you continue your journey towards engineering excellence.
`;

export default function GhostEditorTestPage() {
  const [text, setText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const streamRef = useRef<NodeJS.Timeout | null>(null);

  const startStreaming = () => {
    if (streamRef.current) clearInterval(streamRef.current);
    setText('');
    setIsStreaming(true);

    let index = 0;
    // Simulate varying typing speeds
    const interval = setInterval(() => {
      // Stream a chunk of characters (1-3 chars)
      const chunkSize = Math.floor(Math.random() * 3) + 1;
      const nextChunk = SAMPLE_MDX.slice(index, index + chunkSize);

      setText(prev => prev + nextChunk);
      index += chunkSize;

      if (index >= SAMPLE_MDX.length) {
        clearInterval(interval);
        setIsStreaming(false);
      }
    }, 30); // ~30ms per chunk

    streamRef.current = interval;
  };

  const stopStreaming = () => {
    if (streamRef.current) clearInterval(streamRef.current);
    setIsStreaming(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) clearInterval(streamRef.current);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background p-8 flex flex-col items-center gap-8">
      <div className="w-full max-w-4xl space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-foreground">Ghost Editor Test</h1>
          <div className="flex gap-2">
            <Button onClick={startStreaming} disabled={isStreaming}>
              {text ? 'Restart Streaming' : 'Start Streaming'}
            </Button>
            <Button variant="outline" onClick={stopStreaming} disabled={!isStreaming}>
              Stop
            </Button>
          </div>
        </div>

        <div className="border border-border rounded-xl p-8 bg-muted/20 min-h-[600px] flex flex-col items-center justify-center">
          {text || isStreaming ? (
            <GhostEditor text={text} className="w-full" />
          ) : (
            <div className="text-muted-foreground">Click "Start Streaming" to see the effect</div>
          )}
        </div>
      </div>
    </div>
  );
}
