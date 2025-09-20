declare module 'react-syntax-highlighter' {
  import type { CSSProperties, ComponentType, ReactNode } from 'react';

  export interface SyntaxHighlighterProps {
    language?: string;
    style?: Record<string, unknown> | undefined;
    customStyle?: CSSProperties | undefined;
    codeTagProps?: Record<string, unknown> | undefined;
    showLineNumbers?: boolean | undefined;
    wrapLines?: boolean | undefined;
    wrapLongLines?: boolean | undefined;
    lineNumberStyle?:
      | CSSProperties
      | ((lineNumber: number) => CSSProperties)
      | undefined;
    startingLineNumber?: number | undefined;
    children?: ReactNode;
    useInlineStyles?: boolean | undefined;
    className?: string | undefined;
  }

  export const Prism: ComponentType<SyntaxHighlighterProps>;
  export const Light: ComponentType<SyntaxHighlighterProps>;
  export const Dark: ComponentType<SyntaxHighlighterProps>;
}

declare module 'react-syntax-highlighter/dist/esm/styles/prism' {
  export const oneDark: Record<string, unknown>;
  export const oneLight: Record<string, unknown>;
  const styles: Record<string, Record<string, unknown>>;
  export default styles;
}
