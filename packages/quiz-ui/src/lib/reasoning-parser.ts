export interface ReasoningStep {
  title: string | null;
  content: string;
}

export function parseReasoning(text: string): ReasoningStep[] {
  if (!text) return [];

  // Strip trailing [REDACTED] marker that some models append
  const cleanedText = text.replace(/\s*\[REDACTED\]\s*$/i, '').trim();
  if (!cleanedText) return [];

  // Check if the text contains standard markdown headers used by Gemini/GPT
  // We look for a line that starts and ends with double asterisks
  const hasTitles = /^\*\*.+\*\*$/m.test(cleanedText);

  if (hasTitles) {
    // Titled Mode: Group content by titles
    const lines = cleanedText.split('\n');
    const steps: ReasoningStep[] = [];
    let currentStep: ReasoningStep | null = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const trimmed = line.trim();
      const titleMatch = trimmed.match(/^\*\*(.+?)\*\*$/);

      if (titleMatch?.[1]) {
        // Found a title, start a new step
        currentStep = {
          title: titleMatch[1],
          content: '',
        };
        steps.push(currentStep);
      } else {
        // This is content
        if (!currentStep) {
          // Content before any title (or if no titles found yet in streaming)
          // Create an initial untitled step
          currentStep = { title: null, content: '' };
          steps.push(currentStep);
        }

        // Append content to the current step
        // We preserve the newline structure from the original text
        if (currentStep.content) {
          currentStep.content += '\n';
        }
        currentStep.content += line;
      }
    }

    // Clean up empty steps and trim content
    return steps.map(s => ({ ...s, content: s.content.trim() })).filter(s => s.title || s.content);
  }

  // Untitled Mode (Claude/others): Split by double newlines (paragraphs)
  return cleanedText
    .split(/\n\s*\n/)
    .map(chunk => chunk.trim())
    .filter(Boolean)
    .map(content => ({
      title: null,
      content,
    }));
}
