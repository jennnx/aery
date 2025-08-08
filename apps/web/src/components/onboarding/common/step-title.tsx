import React from "react";

type StepTitleProps = {
  html: string;
};

export default function StepTitle({ html }: StepTitleProps) {
  return (
    <h1
      className="text-2xl font-normal text-gray-900 mb-8 leading-relaxed animate-fade-up"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
