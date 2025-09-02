import React from 'react';

type StepTitleProps = {
  html: string;
};

export default function StepTitle({ html }: StepTitleProps) {
  return (
    <h1
      className="animate-fade-up mb-8 text-2xl leading-relaxed font-normal text-gray-900"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
