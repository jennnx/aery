import React from "react";

type KeyboardTipProps = {
  text: string;
};

export default function KeyboardTip({ text }: KeyboardTipProps) {
  return (
    <div className="text-center mb-4 animate-fade-up">
      <p className="text-xs text-gray-400">
        <strong>Tip:</strong> {text}
      </p>
    </div>
  );
}
