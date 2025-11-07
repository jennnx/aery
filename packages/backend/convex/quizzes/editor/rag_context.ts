const DEFAULT_LIMIT = 5;
const DEFAULT_MIN_SCORE = 0.5;
const DEFAULT_CONTEXT = { before: 1, after: 1 } as const;
const MAX_CHARS_PER_ENTRY = 2000;
const PROMPT_SNIPPET_LIMIT = 3;

type SearchContent = {
  text: string;
};

type SearchRange = {
  entryId: string;
  score: number;
  startOrder: number;
  content: Array<SearchContent>;
};

type SearchEntry = {
  entryId: string;
  title?: string | null;
};

type FormatKnowledgeSnippetsParams = {
  entries: Array<SearchEntry>;
  results: Array<SearchRange>;
  maxCharsPerEntry?: number;
};

export type KnowledgeSnippet = {
  entryId: string;
  title: string | null;
  text: string;
  topScore: number;
};

export function formatKnowledgeSnippets(params: FormatKnowledgeSnippetsParams): KnowledgeSnippet[] {
  const { entries, results, maxCharsPerEntry = MAX_CHARS_PER_ENTRY } = params;

  const formatted: Array<KnowledgeSnippet> = [];

  for (const entry of entries) {
    const entryResults = results
      .filter(result => result.entryId === entry.entryId)
      .sort((a, b) => a.startOrder - b.startOrder);

    if (entryResults.length === 0) {
      continue;
    }

    let text = entry.title ? `# ${entry.title}:\n\n` : '';
    let previousEnd: number | null = null;

    for (const range of entryResults) {
      if (previousEnd !== null && range.startOrder !== previousEnd) {
        text += '\n...\n\n';
      }

      text += range.content.map(chunk => chunk.text).join('\n');
      previousEnd = range.startOrder + range.content.length;
    }

    if (text.length > maxCharsPerEntry) {
      text = `${text.slice(0, maxCharsPerEntry)}…`;
    }

    const topScore = entryResults.reduce<number>((maxScore, range) => {
      return range.score > maxScore ? range.score : maxScore;
    }, 0);

    formatted.push({
      entryId: entry.entryId,
      title: entry.title ?? null,
      text,
      topScore,
    });
  }

  formatted.sort((a, b) => b.topScore - a.topScore);

  return formatted;
}

export function renderKnowledgeContextBlock(snippets: Array<KnowledgeSnippet>): string {
  return snippets
    .map((snippet, index) => {
      // Indent each resource item to make it clear it's sub-content
      const indentedText = snippet.text
        .split('\n')
        .map(line => `  ${line}`)
        .join('\n');
      return `<resource_${index + 1}>\n${indentedText}\n</resource_${index + 1}>`;
    })
    .join('\n\n');
}

export {
  DEFAULT_CONTEXT,
  DEFAULT_LIMIT,
  DEFAULT_MIN_SCORE,
  MAX_CHARS_PER_ENTRY,
  PROMPT_SNIPPET_LIMIT,
};
