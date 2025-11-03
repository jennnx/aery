import { describe, expect, it } from 'vitest';
import { formatKnowledgeSnippets, renderKnowledgeContextBlock } from './rag_context';

describe('rag-context helpers', () => {
  it('formats and orders knowledge snippets by top score', () => {
    const entries = [
      { entryId: 'entry-1', title: 'First Doc' },
      { entryId: 'entry-2', title: null },
    ];

    const results = [
      {
        entryId: 'entry-2',
        score: 0.4,
        startOrder: 0,
        content: [{ text: 'Second doc paragraph one.' }],
      },
      {
        entryId: 'entry-1',
        score: 0.9,
        startOrder: 0,
        content: [{ text: 'First doc intro.' }],
      },
      {
        entryId: 'entry-1',
        score: 0.7,
        startOrder: 2,
        content: [{ text: 'First doc follow-up.' }],
      },
    ];

    const snippets = formatKnowledgeSnippets({ entries, results });

    expect(snippets).toHaveLength(2);
    expect(snippets[0]?.entryId).toBe('entry-1');
    expect(snippets[0]?.text).toContain('# First Doc');
    expect(snippets[0]?.text).toContain('First doc intro.');
    expect(snippets[0]?.text).toContain('First doc follow-up.');
    expect(snippets[0]?.text).toContain('...');
    expect(snippets[1]?.entryId).toBe('entry-2');
  });

  it('truncates long snippets and appends an ellipsis', () => {
    const entries = [{ entryId: 'entry-3', title: null }];
    const results = [
      {
        entryId: 'entry-3',
        score: 0.6,
        startOrder: 0,
        content: [{ text: 'a'.repeat(50) }],
      },
    ];

    const snippets = formatKnowledgeSnippets({ entries, results, maxCharsPerEntry: 10 });

    expect(snippets).toHaveLength(1);
    expect(snippets[0]?.text.endsWith('…')).toBe(true);
  });

  it('renders knowledge context blocks wrapped in resource tags', () => {
    const snippets = [
      {
        entryId: 'entry-4',
        title: 'Doc',
        text: 'Doc content',
        topScore: 0.8,
      },
      {
        entryId: 'entry-5',
        title: null,
        text: 'More content',
        topScore: 0.7,
      },
    ];

    const block = renderKnowledgeContextBlock(snippets);

    expect(block).toContain('Doc content');
    expect(block).toContain('More content');
    expect(block).toContain('<resource_1>');
    expect(block).toContain('</resource_1>');
    expect(block).toContain('<resource_2>');
    expect(block).toContain('</resource_2>');
    expect(block).not.toContain('---');
  });
});
