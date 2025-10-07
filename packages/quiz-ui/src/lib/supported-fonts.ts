export type SupportedFont = {
  key: string;
  label: string;
  cssStack: string;
  googleHref?: string;
};

// Shared source of truth for supported quiz fonts
// cssStack should be the exact string stored in theme.fontFamily
export const SUPPORTED_FONTS: Array<SupportedFont> = [
  {
    key: 'inter',
    label: 'Inter',
    cssStack:
      'Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
    googleHref:
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  },
  {
    key: 'source-sans-3',
    label: 'Source Sans 3',
    cssStack:
      '"Source Sans 3", ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
    googleHref:
      'https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;500;600;700&display=swap',
  },
  {
    key: 'poppins',
    label: 'Poppins',
    cssStack:
      'Poppins, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
    googleHref:
      'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap',
  },
  {
    key: 'nunito',
    label: 'Nunito',
    cssStack:
      'Nunito, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
    googleHref:
      'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700&display=swap',
  },
  {
    key: 'lora',
    label: 'Lora',
    cssStack:
      'Lora, ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
    googleHref:
      'https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600;700&display=swap',
  },
  {
    key: 'playfair-display',
    label: 'Playfair Display',
    cssStack:
      '"Playfair Display", ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
    googleHref:
      'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&display=swap',
  },
  // Keep a non-Google fallback option
  {
    key: 'system',
    label: 'System UI',
    cssStack:
      'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
  },
];

export function findFontByKey(key: string): SupportedFont | undefined {
  return SUPPORTED_FONTS.find(f => f.key === key);
}

export function findFontByStack(stack?: string): SupportedFont | undefined {
  if (!stack) return undefined;
  return SUPPORTED_FONTS.find(f => f.cssStack === stack);
}
