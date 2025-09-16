import { Button } from '@aery/ui/components/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import { useEffect, useState } from 'react';

export function EditQuizModal({
  open,
  onOpenChange,
  title,
  onTitleChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  onTitleChange: (title: string) => void;
}) {
  const [inputTitle, setTitle] = useState(title);
  useEffect(() => {
    setTitle(title);
  }, [title]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <form>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit title</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-3">
              <Label htmlFor="name-1">Title</Label>
              <Input
                id="name-1"
                name="name"
                value={inputTitle}
                onChange={e => setTitle(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit" onClick={() => onTitleChange(inputTitle)}>
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </form>
    </Dialog>
  );
}
