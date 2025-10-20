import { Button } from '@aery/ui/components/button';
import { Field, FieldDescription, FieldLabel } from '@aery/ui/components/field';
import { Input } from '@aery/ui/components/input';
import { Textarea } from '@aery/ui/components/textarea';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { CanvasSection } from '../ui/canvas-section';

interface Link {
  id: string;
  description: string;
  url: string;
}

export default function ResultsSettings() {
  const [customInstructions, setCustomInstructions] = useState('');
  const [links, setLinks] = useState<Link[]>([]);

  const addLink = () => {
    setLinks([...links, { id: crypto.randomUUID(), description: '', url: '' }]);
  };

  const removeLink = (id: string) => {
    setLinks(links.filter(link => link.id !== id));
  };

  const updateLink = (id: string, field: 'description' | 'url', value: string) => {
    setLinks(links.map(link => (link.id === id ? { ...link, [field]: value } : link)));
  };

  return (
    <CanvasSection
      title="Results Settings"
      subtitle="Configure additional settings for personalized results"
    >
      <div className="space-y-8">
        <Field>
          <FieldLabel className="text-sm font-semibold">Custom Instructions</FieldLabel>
          <FieldDescription>
            Additional guidance for the LLM when generating personalized results
          </FieldDescription>
          <Textarea
            rows={4}
            className="resize-none"
            value={customInstructions}
            onChange={e => setCustomInstructions(e.target.value)}
            placeholder="Add custom instructions for result generation..."
          />
        </Field>

        <Field>
          <FieldLabel className="text-sm font-semibold">Links</FieldLabel>
          <FieldDescription>
            The LLM may include these links in results as it sees fit, or per your instructions
          </FieldDescription>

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
        </Field>

        <Field>
          <FieldLabel className="text-sm font-semibold">Images</FieldLabel>
          <FieldDescription>
            The LLM may include these images in results as it sees fit, or per your instructions
          </FieldDescription>
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 px-4 py-8 text-center">
            <p className="text-sm text-slate-500">Coming soon</p>
          </div>
        </Field>
      </div>
    </CanvasSection>
  );
}
