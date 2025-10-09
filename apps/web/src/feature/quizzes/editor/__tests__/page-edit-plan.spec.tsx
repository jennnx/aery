import { describe, it } from 'vitest';

describe('Page Edit Plan - Question', () => {
  it.todo('Edit prompt only');
  it.todo('Add hint when none existed');
  it.todo('Set label at index 0');
  it.todo('Insert option at end');
  it.todo('optionsReplace: replace placeholders with two labels');
  it.todo('Type change single → multi preserves options and sets defaults');
  it.todo('Multi: set minSelections only (clamped)');
  it.todo('Likert: change min and max with labels');
  it.todo('Text: set maxLength only');
  it.todo('No-op hint change is hidden (blank → blank)');
});

describe('Page Edit Plan - Welcome', () => {
  it.todo('Edit title only');
});

// TODO Matrix for comprehensive coverage
describe('Page Edit Plan - TODO Matrix', () => {
  // General
  it.todo('No change: preview shows no rows, apply does nothing');

  // Prompt / Hint
  it.todo('Remove existing hint');
  it.todo('Edit prompt and hint together');

  // Options granular
  it.todo('Insert option at beginning (index 0)');
  it.todo('Insert option at middle');
  it.todo('Remove option at beginning');
  it.todo('Remove option at middle');
  it.todo('Remove option at end');
  it.todo('Mixed set+remove+insert yields correct final order');
  it.todo('No-op set of identical label is hidden in preview');

  // Options replace
  it.todo('optionsReplace: replace with single label');
  it.todo('optionsReplace: replace with six labels');
  it.todo('optionsReplace: remove all options (becomes empty)');

  // Type changes
  it.todo('Type change multi → single preserves options');
  it.todo('Type change any → likert clears options and sets default labels');
  it.todo('Type change text → single seeds two options');
  it.todo('Type change number → single seeds two options');

  // Multi validations
  it.todo('Multi: set maxSelections only (clamped)');
  it.todo('Multi: min > max request clamps and remains valid');

  // Likert validations
  it.todo('Likert: change min only');
  it.todo('Likert: change max only');
  it.todo('Likert: invalid >9 rejected by simulation');

  // Text validations
  it.todo('Text: set minLength only');
  it.todo('Text: set both minLength and maxLength');

  // Number validations
  it.todo('Number: set minValue only');
  it.todo('Number: set maxValue only');
  it.todo('Number: set min and max with integer flipped');

  // Flags
  it.todo('allowCustomInput: toggle on');
  it.todo('allowCustomInput: toggle off');

  // Error states (simulation/backend)
  it.todo('Error: OUT_OF_BOUNDS remove index rejected');
  it.todo('Error: INVALID_RANGE likert > 9 rejected');

  // Complex multi-part
  it.todo('Complex: type → multi + prompt + insert and set');
  it.todo('Complex: type → likert + optionsReplace + range');
  it.todo('Complex: type → text + remove hint + increase maxLength');
});
