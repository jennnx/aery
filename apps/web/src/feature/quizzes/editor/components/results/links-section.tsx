import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import { Plus, X } from 'lucide-react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';

export function LinksSection() {
  const links = useQuizDraftStore(s => s.draft?.results?.links ?? []);
  const addLinkAction = useQuizDraftStore(s => s.addLink);
  const updateLinkAction = useQuizDraftStore(s => s.updateLink);
  const removeLinkAction = useQuizDraftStore(s => s.removeLink);

  const addLink = () => {
    addLinkAction({ id: crypto.randomUUID(), description: '', url: '' });
  };

  const removeLink = (id: string) => {
    removeLinkAction(id);
  };

  const updateLink = (id: string, field: 'description' | 'url', value: string) => {
    updateLinkAction(id, field, value);
  };

  return (
    <div>
      <h4 className="text-sm font-semibold text-slate-900 mb-1">Links</h4>
      <p className="text-sm text-slate-600 mb-4">
        The LLM may include these links in results as it sees fit, or per your instructions
      </p>
      <div className="space-y-3">
        {links.map(link => (
          <div key={link.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 space-y-2">
                <Input
                  placeholder="Link description"
                  value={link.description}
                  onChange={e => updateLink(link.id, 'description', e.target.value)}
                />
                <Input
                  placeholder="https://example.com"
                  value={link.url}
                  onChange={e => updateLink(link.id, 'url', e.target.value)}
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeLink(link.id)}
                className="shrink-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={addLink} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            <span>Add Link</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
