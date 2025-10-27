/**
 * Generate submission and lead data for seed testing
 */

import type { QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';
import type { Id } from '../../types';
import type { InsertLeadArgs, InsertSubmissionArgs } from '../mutations';
import { generateAnswers } from './answers';

/**
 * Generates a realistic submission and lead pair
 *
 * @param questions - The questions from the quiz to generate answers for
 * @param quizId - The quiz ID this submission belongs to
 * @param releaseId - The release ID this submission is for
 * @param businessProfileId - The business profile ID for the lead
 * @returns Tuple of [submissionData, leadData] ready to pass to insertSubmission and insertLead mutations
 *
 * PII Generation Probabilities:
 * - email: 95% chance of inclusion
 * - fullName: 10% chance of inclusion
 * - All other fields (name, companyName, firstName, lastName, phone, address, other): 1% chance each
 */
export function generateSubmissionAndLead(
  questions: QuestionDraft[],
  quizId: Id<'quizzes'>,
  releaseId: Id<'quizReleases'>,
  businessProfileId: Id<'businessProfiles'>
): [
  Omit<InsertSubmissionArgs, 'releaseId' | 'draftId'> & {
    releaseId: Id<'quizReleases'>;
    draftId: null;
  },
  Omit<InsertLeadArgs, 'submissionId'> & {
    submissionId: Id<'submissions'>; // Placeholder, will be replaced after insertion
  },
] {
  // Generate answers for all questions
  const answers = generateAnswers(questions);

  // Generate markdown result
  const markdownResult = generateMarkdownResult();

  // Generate PII with specified probabilities
  const pii = generatePII();

  // Generate lead score (either numeric 1-10 or categorical string)
  const leadScore = generateLeadScore();

  // Generate optional notes (50% chance)
  const notes = faker.datatype.boolean() ? generateNotes() : undefined;

  const submissionData = {
    quizId,
    releaseId,
    draftId: null,
    source: 'hosted' as const,
    answers,
    markdownResult,
  };

  const leadData = {
    quizId,
    businessProfileId,
    releaseId,
    submissionId: 'placeholder-submission-id' as Id<'submissions'>, // Will be replaced after insertion
    pii,
    leadScore,
    notes,
  };

  return [submissionData, leadData];
}

/**
 * Generate realistic markdown result for quiz completion
 */
function generateMarkdownResult(): string {
  const templates = [
    () => {
      const heading = faker.helpers.arrayElement([
        'Your Results',
        'Thank You for Completing the Quiz',
        'Here Are Your Personalized Results',
        'Your Quiz Results Are Ready',
      ]);
      const body = faker.lorem.paragraphs(2);
      const action = faker.helpers.arrayElement([
        'Check your email for next steps.',
        'Our team will reach out to you soon.',
        'Download your personalized report below.',
        'Share your results with your team.',
      ]);
      return `# ${heading}\n\n${body}\n\n**Next Steps:** ${action}`;
    },
    () => {
      const intro = faker.lorem.sentence();
      const points = Array.from({ length: 3 }).map(() => `- ${faker.lorem.sentence()}`);
      const conclusion = faker.lorem.sentence();
      return `${intro}\n\n${points.join('\n')}\n\n${conclusion}`;
    },
    () => {
      const thankYou = 'Thank you for taking the time to complete this quiz!';
      const analysis = faker.lorem.paragraph();
      const recommendation = `**Recommendation:** ${faker.lorem.sentence()}`;
      return `${thankYou}\n\n${analysis}\n\n${recommendation}`;
    },
    () => {
      const title = faker.company.buzzPhrase();
      const description = faker.lorem.paragraphs(1);
      return `## Based on your answers: ${title}\n\n${description}\n\n*Results generated on ${faker.date.recent().toLocaleDateString()}*`;
    },
  ];

  const generator = faker.helpers.arrayElement(templates);
  const md = generator();
  return ensureSecondPerson(md);
}

function ensureSecondPerson(input: string): string {
  const lower = input.toLowerCase();
  if (lower.includes('you')) return input;
  const appendix = '\n\nYou can use these insights to take your next step.';
  return `${input}${appendix}`;
}

/**
 * Generate PII with specified probability distribution
 * - email: 95% chance
 * - fullName: 10% chance
 * - All other fields: 1% chance each
 */
function generatePII(): {
  email?: string;
  name?: string;
  companyName?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  phone?: string;
  address?: string;
  other?: string;
} {
  const pii: {
    email?: string;
    name?: string;
    companyName?: string;
    firstName?: string;
    lastName?: string;
    fullName?: string;
    phone?: string;
    address?: string;
    other?: string;
  } = {};

  // Email: 95% chance
  if (faker.datatype.boolean({ probability: 0.95 })) {
    pii.email = faker.internet.email();
  }

  // Generate firstName and lastName first (they're used for fullName)
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();

  // fullName: 10% chance
  if (faker.datatype.boolean({ probability: 0.1 })) {
    pii.fullName = `${firstName} ${lastName}`;
  }

  // firstName: 1% chance
  if (faker.datatype.boolean({ probability: 0.01 })) {
    pii.firstName = firstName;
  }

  // lastName: 1% chance
  if (faker.datatype.boolean({ probability: 0.01 })) {
    pii.lastName = lastName;
  }

  // name: 1% chance
  if (faker.datatype.boolean({ probability: 0.01 })) {
    pii.name = faker.person.fullName();
  }

  // companyName: 1% chance
  if (faker.datatype.boolean({ probability: 0.01 })) {
    pii.companyName = faker.company.name();
  }

  // phone: 1% chance
  if (faker.datatype.boolean({ probability: 0.01 })) {
    pii.phone = faker.phone.number();
  }

  // address: 1% chance
  if (faker.datatype.boolean({ probability: 0.01 })) {
    pii.address = faker.location.streetAddress({ useFullAddress: true });
  }

  // other: 1% chance
  if (faker.datatype.boolean({ probability: 0.01 })) {
    pii.other = faker.lorem.sentence();
  }

  return pii;
}

/**
 * Generate lead score (either numeric 1-10 or categorical string)
 */
function generateLeadScore(): number | string {
  // 50% chance of numeric, 50% chance of categorical
  if (faker.datatype.boolean()) {
    // Numeric score: 1-10
    return faker.number.int({ min: 1, max: 10 });
  }

  // Categorical score
  return faker.helpers.arrayElement(['hot', 'warm', 'cold', 'qualified', 'unqualified']);
}

/**
 * Generate realistic notes for a lead
 */
function generateNotes(): string {
  const templates = [
    () => `High-value prospect. ${faker.lorem.sentence()}`,
    () => `Follow up in ${faker.number.int({ min: 1, max: 7 })} days.`,
    () => `Interested in ${faker.company.buzzNoun()}. ${faker.lorem.sentence()}`,
    () => `Budget: ${faker.finance.amount({ min: 1000, max: 100000, symbol: '$' })}`,
    () => `Decision maker: ${faker.person.jobTitle()}`,
    () => faker.lorem.sentences(2),
    () => `Needs demo of ${faker.company.buzzAdjective()} features.`,
    () => `Current solution: ${faker.company.name()}. Looking to switch.`,
  ];

  const generator = faker.helpers.arrayElement(templates);
  return generator();
}
