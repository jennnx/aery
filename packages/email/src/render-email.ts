import type { ReactElement } from 'react';
import { renderAsync } from '@react-email/render';

export type RenderEmailOptions = {
  plainText?: string;
  pretty?: boolean;
};

export type RenderEmailResult = {
  html: string;
  text: string;
};

export const renderEmail = async (
  element: ReactElement,
  options: RenderEmailOptions = {}
): Promise<RenderEmailResult> => {
  const { plainText, pretty = true } = options;

  const html = await renderAsync(element, {
    pretty,
  });

  const text =
    plainText ??
    (await renderAsync(element, {
      plainText: true,
    }));

  return { html, text };
};
