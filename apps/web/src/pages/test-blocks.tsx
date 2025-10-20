import { api } from '@aery/backend/_generated/api';
import { MDXContent } from '@aery/ui/components/blocks/mdx-content';
import { Button } from '@aery/ui/components/button';
import { useAction } from 'convex/react';
import { useState } from 'react';

export default function TestBlocksPage() {
  const action = useAction(api.runtime.actions.testMDX);

  const [code, setCode] = useState<string | null>(null);

  return (
    <div className="flex flex-col prose min-h-screen items-center justify-center max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold text-foreground">Under Construction</h1>
      {code == null ? (
        <Button
          type="button"
          onClick={async () => {
            const res = await action();
            setCode(res);
          }}
        >
          Go
        </Button>
      ) : null}
      {code == null ? null : <MDXContent code={code} />}
    </div>
  );
}
