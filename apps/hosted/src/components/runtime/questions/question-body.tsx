import * as React from 'react';
import type {
  Answer,
  LikertAnswer,
  MultiAnswer,
  Question,
  ShortTextNumberAnswer,
  ShortTextTextAnswer,
  SingleAnswer,
} from '@aery/types';
import SingleQuestion from './single-question';
import MultiQuestion from './multi-question';
import LikertQuestion from './likert-question';
import ShortTextQuestion from './short-text-question';

type Props = {
  question: Question;
  value: Answer | null;
  onChange: (val: Answer | null) => void;
};

export default function QuestionBody({ question, value, onChange }: Props) {
  if (question.type === 'single') {
    return (
      <SingleQuestion
        question={question}
        value={(value as SingleAnswer | null) ?? null}
        onChange={onChange}
      />
    );
  }
  if (question.type === 'multi') {
    return (
      <MultiQuestion
        question={question}
        value={(value as MultiAnswer | null) ?? null}
        onChange={onChange}
      />
    );
  }
  if (question.type === 'likert') {
    return (
      <LikertQuestion
        question={question}
        value={(value as LikertAnswer | null) ?? null}
        onChange={onChange}
      />
    );
  }
  if (question.type === 'shortText') {
    return (
      <ShortTextQuestion
        question={question}
        value={
          ((value as ShortTextTextAnswer | ShortTextNumberAnswer | null) ??
            null) as ShortTextTextAnswer | ShortTextNumberAnswer | null
        }
        onChange={onChange}
      />
    );
  }
  return null;
}
