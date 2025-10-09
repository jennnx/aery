import type * as React from 'react';
import { MagicDiffPreview } from './magic-diff-preview.tsx';

export function PagePlanPreview({
  current,
  plan,
}: {
  current: {
    type?: string;
    prompt?: string;
    hintText?: string | null;
    options?: Array<{ index: number; label: string }>;
    multi?: { minSelections?: number; maxSelections?: number };
    likert?: {
      min?: number;
      max?: number;
      leftLabel?: string;
      rightLabel?: string;
    };
    text?: { minLength?: number; maxLength?: number };
    number?: { minValue?: number; maxValue?: number; integer?: boolean };
  };
  plan: any;
}) {
  const list: Array<React.ReactElement> = [];

  const sameText = (a?: string | null, b?: string | null) => (a ?? '').trim() === (b ?? '').trim();

  if (plan.kind === 'question') {
    const c = current;
    const ch = plan.changes ?? {};
    if (ch.type && ch.type !== c.type) {
      list.push(
        <section key="type" className="rounded-md border p-2">
          <div className="text-xs font-medium text-muted-foreground">Type</div>
          <MagicDiffPreview before={String(c.type ?? '')} after={String(ch.type)} />
        </section>
      );
    }
    if (ch.prompt && !sameText(c.prompt, ch.prompt)) {
      list.push(
        <section key="prompt" className="rounded-md border p-2">
          <div className="text-xs font-medium text-muted-foreground">Prompt</div>
          <MagicDiffPreview before={String(c.prompt ?? '')} after={String(ch.prompt)} />
        </section>
      );
    }
    if (ch.hintText !== undefined && !sameText(c.hintText ?? '', ch.hintText ?? '')) {
      list.push(
        <section key="hint" className="rounded-md border p-2">
          <div className="text-xs font-medium text-muted-foreground">Hint</div>
          <MagicDiffPreview before={String(c.hintText ?? '')} after={String(ch.hintText ?? '')} />
        </section>
      );
    }
    if (Array.isArray(ch.optionsReplace) && ch.optionsReplace.length > 0) {
      const before = (c.options ?? []).map(o => o.label).join(' | ');
      const after = (ch.optionsReplace as string[]).join(' | ');
      if (!sameText(before, after)) {
        list.push(
          <section key="optionsReplace" className="rounded-md border p-2">
            <div className="text-xs font-medium text-muted-foreground">Options</div>
            <MagicDiffPreview before={before} after={after} />
          </section>
        );
      }
    } else if (Array.isArray(ch.options) && ch.options.length > 0) {
      const rows: Array<React.ReactElement> = [];
      ch.options.forEach((op: any, idx: number) => {
        if (op.op === 'set') {
          const prev = c.options?.find(o => o.index === op.index)?.label ?? '';
          if (sameText(prev, op.label)) return;
          rows.push(
            <div key={`opt-${idx}`} className="text-xs">
              <div className="text-muted-foreground">Option {op.index + 1}</div>
              <MagicDiffPreview before={prev} after={op.label} />
            </div>
          );
          return;
        }
        if (op.op === 'insert') {
          rows.push(
            <div key={`opt-${idx}`} className="text-xs">
              Insert Option {op.index + 1}: "{op.label}"
            </div>
          );
          return;
        }
        rows.push(
          <div key={`opt-${idx}`} className="text-xs">
            Remove Option {op.index + 1}
          </div>
        );
      });
      if (rows.length > 0) {
        list.push(
          <section key="options" className="rounded-md border p-2">
            <div className="text-xs font-medium text-muted-foreground">Options</div>
            <div className="space-y-2">{rows}</div>
          </section>
        );
      }
    }
    if (ch.multi) {
      const prev = `${c.multi?.minSelections ?? 0}..${c.multi?.maxSelections ?? 0}`;
      const next = `${ch.multi.minSelections ?? c.multi?.minSelections ?? 0}..${
        ch.multi.maxSelections ?? c.multi?.maxSelections ?? 0
      }`;
      if (prev !== next) {
        list.push(
          <section key="multi" className="rounded-md border p-2">
            <div className="text-xs font-medium text-muted-foreground">Multi Selections</div>
            <MagicDiffPreview before={prev} after={next} />
          </section>
        );
      }
    }
    if (ch.likert) {
      const prev = `${c.likert?.min ?? 1}..${c.likert?.max ?? 5}`;
      const next = `${ch.likert.min ?? c.likert?.min ?? 1}..${ch.likert.max ?? c.likert?.max ?? 5}`;
      if (prev !== next) {
        list.push(
          <section key="likert" className="rounded-md border p-2">
            <div className="text-xs font-medium text-muted-foreground">Likert Range</div>
            <MagicDiffPreview before={prev} after={next} />
          </section>
        );
      }
    }
    if (ch.text) {
      const prev = `${c.text?.minLength ?? 0}..${c.text?.maxLength ?? 280}`;
      const next = `${ch.text.minLength ?? c.text?.minLength ?? 0}..${
        ch.text.maxLength ?? c.text?.maxLength ?? 280
      }`;
      if (prev !== next) {
        list.push(
          <section key="text" className="rounded-md border p-2">
            <div className="text-xs font-medium text-muted-foreground">Text Length</div>
            <MagicDiffPreview before={prev} after={next} />
          </section>
        );
      }
    }
    if (ch.number) {
      const prev = `${c.number?.minValue ?? 0}..${c.number?.maxValue ?? 100}`;
      const next = `${ch.number.minValue ?? c.number?.minValue ?? 0}..${
        ch.number.maxValue ?? c.number?.maxValue ?? 100
      }`;
      if (prev !== next) {
        list.push(
          <section key="number" className="rounded-md border p-2">
            <div className="text-xs font-medium text-muted-foreground">Number Range</div>
            <MagicDiffPreview before={prev} after={next} />
          </section>
        );
      }
    }
  }

  if (list.length === 0)
    return <div className="text-xs text-muted-foreground">No changes proposed.</div>;
  return <div className="space-y-2">{list}</div>;
}
