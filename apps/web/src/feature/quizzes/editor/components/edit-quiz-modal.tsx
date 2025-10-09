import { Button } from '@aery/ui/components/button.tsx';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog.tsx';
import { Input } from '@aery/ui/components/input.tsx';
import { Label } from '@aery/ui/components/label.tsx';
import { Textarea } from '@aery/ui/components/textarea.tsx';
import { useEffect, useState } from 'react';

export function EditQuizModal({
  open,
  onOpenChange,
  title,
  purpose,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  purpose: string;
  onSave: (details: { title: string; purpose: string }) => void;
}) {
  const [inputTitle, setTitle] = useState(title);
  const [inputPurpose, setPurpose] = useState(purpose);
  useEffect(() => {
    setTitle(title);
  }, [title]);
  useEffect(() => {
    setPurpose(purpose);
  }, [purpose]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextTitle = inputTitle.trim() || title;
    const nextPurpose = inputPurpose.trim() || purpose;
    onSave({ title: nextTitle, purpose: nextPurpose });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <form onSubmit={handleSubmit}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Edit quiz details</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-3">
              <Label for="name-1">Title</Label>
              <Input
                id="name-1"
                name="name"
                value={inputTitle}
                onChange={e => setTitle(e.target.value)}
              />
            </div>
            <div className="grid gap-3">
              <Label for="purpose-1">Purpose</Label>
              <Textarea
                id="purpose-1"
                value={inputPurpose}
                onChange={event => setPurpose(event.target.value)}
                rows={6}
                placeholder="Describe what this quiz should accomplish, who it serves, and what outcome it should deliver."
              />
              <p className="text-muted-foreground text-xs">
                This text will be visible to Aery's AI models to help guide your quiz creation
                process. It is not visible to your end users.
              </p>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild={true}>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit">Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </form>
    </Dialog>
  );
}
