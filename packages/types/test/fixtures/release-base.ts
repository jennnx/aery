export const baseQ = [
  {
    id: 'q1',
    type: 'single',
    prompt: 'Pick one',
    required: true,
    options: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ],
  },
  {
    id: 'q2',
    type: 'likert',
    prompt: 'Rate',
    required: true,
    validation: { min: 1, max: 5 },
  },
  {
    id: 'q3',
    type: 'text',
    prompt: 'Say something',
    required: false,
    validation: { minLength: 0, maxLength: 280 },
  },
  {
    id: 'q4',
    type: 'number',
    prompt: 'Enter age',
    required: false,
    validation: { minValue: 0, maxValue: 120, integer: true },
  },
];
