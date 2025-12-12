import { registry } from './registry';

/**
 * Composes helper text for the LLM runtime prompt describing available blocks.
 *
 * @param disallowedBlocks - Array of block names to exclude from the guide
 * @returns Component Cheatsheet documentation
 */
export function composeBlockHelperText(
  disallowedBlocks: Array<keyof typeof registry> = []
): string {
  const disallowedSet = new Set(disallowedBlocks);
  const sections: string[] = [];

  for (const [blockName, module] of Object.entries(registry)) {
    if (disallowedSet.has(blockName as keyof typeof registry)) {
      continue;
    }
    if (!module.manual || typeof module.manual !== 'object') {
      continue;
    }

    const { manual } = module;
    if (
      !manual.name ||
      !manual.oneLiner ||
      !manual.description ||
      !manual.props ||
      !manual.example
    ) {
      continue;
    }

    // Convert component name to PascalCase for the header
    const pascalName = blockName
      .split('-')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join('');

    const propsList = Object.entries(manual.props)
      .map(([name, spec]) => {
        const typeStr = spec.type === 'enum' ? `enum(${spec.enumValues?.join('|')})` : spec.type;
        const reqStr = spec.required ? 'required' : 'optional';
        const defaultStr = spec.default !== undefined ? `, default: ${spec.default}` : '';
        const notesStr = spec.notes ? ` ${spec.notes}` : '';
        return `- ${name} (${typeStr}, ${reqStr}${defaultStr}): ${spec.description}${notesStr}`;
      })
      .join('\n');

    const entry = `### <${pascalName} />
${manual.oneLiner}
${manual.description}

Props:
${propsList}

Example:
${manual.example}`;

    sections.push(entry);
  }

  if (sections.length === 0) {
    return '';
  }

  return [
    'COMPONENT CHEATSHEET:',
    'You have access to the following React components. Use them directly in your Markdown.',
    'Do NOT use code blocks or JSON. Write raw JSX.',
    '',
    ...sections,
  ].join('\n\n');
}
