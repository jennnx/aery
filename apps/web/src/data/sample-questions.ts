import { faker } from '@faker-js/faker';
import type { Question } from '@aery/types';

function generateOptionIds(count: number): Array<string> {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const ids: Array<string> = [];
  for (let i = 0; i < count; i += 1) {
    const letter = letters[i % letters.length];
    ids.push(`opt_${letter}`);
  }
  return ids;
}

export function generateSampleQuestions(): Array<Question> {
  const q1: Question = {
    id: 'q1',
    type: 'single',
    prompt: faker.helpers.arrayElement([
      `Which of the following best describes your ${faker.company.buzzNoun()}?`,
      `Pick the option that best fits your current ${faker.hacker.ingverb()} needs:`,
      `Choose the ${faker.commerce.productAdjective()} option that fits you best:`,
    ]),
    hintText: faker.helpers.maybe(() => faker.lorem.sentence(), {
      probability: 0.4,
    }),
    required: true,
    allowCustomInput: false,

    options: generateOptionIds(3).map(id => ({
      id,
      label: faker.commerce.productName(),
    })),
  };

  const q2: Question = {
    id: 'q2',
    type: 'multi',
    prompt: `Select all ${faker.hacker.adjective()} features that matter to you`,
    hintText: 'Pick as many as you like (up to three)',
    required: false,
    validation: { minSelections: 0, maxSelections: 3 },
    allowCustomInput: false,
    options: generateOptionIds(5).map(id => ({
      id,
      label: faker.company.buzzPhrase(),
    })),
  };

  const q3: Question = {
    id: 'q3',
    type: 'likert',
    prompt: `On a scale from 1–5, how likely are you to ${faker.hacker.verb()} ${faker.company.buzzNoun()} this quarter?`,
    hintText: '1 = Not at all, 5 = Very likely',
    required: true,
    validation: { min: 1, max: 5 },
    allowCustomInput: false,
    leftLabel: 'Not at all',
    rightLabel: 'Very likely',
  };

  const q4: Question = {
    id: 'q4',
    type: 'text',
    prompt: `Briefly describe your top ${faker.hacker.noun()} goal`,
    hintText: faker.helpers.maybe(() => 'A short sentence is fine', {
      probability: 0.5,
    }),
    required: false,
    validation: { minLength: 0, maxLength: 280, pattern: '.*' },
    allowCustomInput: true,
    placeholder: faker.helpers.arrayElement([
      'e.g., Launch campaign in 30 days',
      'e.g., Increase qualified leads',
      'e.g., Improve onboarding conversion',
    ]),
  } as const;

  const q5: Question = {
    id: 'q5',
    type: 'single',
    prompt: `Which ${faker.commerce.product()} category aligns with your needs?`,
    required: true,
    allowCustomInput: false,

    options: generateOptionIds(4).map(id => ({
      id,
      label: faker.commerce.department(),
    })),
  };

  const q6: Question = {
    id: 'q6',
    type: 'number',
    prompt: `What is your monthly budget (USD) for ${faker.company.buzzNoun()}?`,
    hintText: faker.helpers.maybe(() => 'Enter a whole number', {
      probability: 0.5,
    }),
    required: true,
    validation: { minValue: 0, maxValue: 100000, integer: true },
    allowCustomInput: true,
    placeholder: faker.helpers.arrayElement(['500', '1500', '2500', '5000']),
  } as const;

  return [q1, q2, q3, q4, q5, q6];
}

export default generateSampleQuestions;
