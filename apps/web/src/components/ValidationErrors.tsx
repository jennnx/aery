import { Alert, AlertDescription, AlertTitle } from "@aery/ui/components/alert";
import { Button } from "@aery/ui/components/button";
import { Copy } from "lucide-react";
import { useMemo } from "react";

type Props = {
  errors: string[];
};

export default function ValidationErrors({ errors }: Props) {
  const text = useMemo(() => errors.join("\n"), [errors]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // no-op
    }
  };

  return (
    <Alert variant="destructive" className="space-y-3">
      <div className="flex items-center justify-between">
        <AlertTitle>Fix these before publishing ({errors.length})</AlertTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          aria-label="Copy errors"
        >
          <Copy className="mr-1" /> Copy
        </Button>
      </div>
      <AlertDescription>
        <ul className="list-disc pl-5 space-y-1">
          {errors.map((e, idx) => {
            const [path, ...rest] = e.split(": ");
            const message = rest.join(": ") || "";
            return (
              <li key={idx} className="break-words">
                <code className="font-mono text-xs bg-muted/40 px-1 py-0.5 rounded">
                  {path}
                </code>
                {message ? <span className="ml-2">{message}</span> : null}
              </li>
            );
          })}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
