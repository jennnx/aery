import React from 'react';

type KeyboardTipProps = {
  text: string;
};

export default function KeyboardTip({ text }: KeyboardTipProps) {
  return (
    <div className="animate-fade-up mb-4 text-center">
      <p className="text-xs text-gray-400">
        <strong>Tip:</strong> {text}
      </p>
    </div>
  );
}
