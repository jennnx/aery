import React from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = {
  content: string;
  className?: string;
};

export default function Markdown({ content, className }: Props) {
  const components: Components = {
    h1: (props) => (
      <h1
        className="text-xl font-semibold text-gray-900 mt-4 mb-2"
        {...props}
      />
    ),
    h2: (props) => (
      <h2
        className="text-lg font-semibold text-gray-900 mt-4 mb-2"
        {...props}
      />
    ),
    h3: (props) => (
      <h3
        className="text-base font-semibold text-gray-900 mt-3 mb-2"
        {...props}
      />
    ),
    p: (props) => (
      <p className="leading-relaxed text-gray-700 my-2 text-left" {...props} />
    ),
    a: (props: React.ComponentPropsWithoutRef<"a">) => (
      <a
        {...props}
        target="_blank"
        rel="noopener noreferrer"
        className={`text-blue-600 hover:underline ${props.className ?? ""}`}
      />
    ),
    ul: (props) => <ul className="list-disc pl-5 my-2 text-left" {...props} />,
    ol: (props) => (
      <ol className="list-decimal pl-5 my-2 text-left" {...props} />
    ),
    li: (props) => <li className="my-1" {...props} />,
    code: (
      props: {
        inline?: boolean;
        className?: string;
        children?: React.ReactNode;
      } & React.HTMLAttributes<HTMLElement>,
    ) => {
      const { inline, className: codeClassName, children, ...rest } = props;
      if (inline) {
        return (
          <code
            className={`rounded bg-gray-100 px-1 py-0.5 text-[0.85em] ${codeClassName ?? ""}`}
            {...rest}
          >
            {children}
          </code>
        );
      }
      return (
        <pre className="bg-gray-900 text-gray-100 rounded p-3 overflow-auto text-sm">
          <code className={codeClassName} {...rest}>
            {children}
          </code>
        </pre>
      );
    },
    blockquote: (props) => (
      <blockquote
        className="border-l-2 border-gray-300 pl-3 italic text-gray-700 my-3"
        {...props}
      />
    ),
    hr: (props) => <hr className="my-4 border-gray-200" {...props} />,
    table: (props) => (
      <div className="overflow-x-auto my-3">
        <table className="w-full text-left text-sm" {...props} />
      </div>
    ),
    th: (props) => (
      <th
        className="border-b border-gray-200 px-2 py-1 font-medium"
        {...props}
      />
    ),
    td: (props) => (
      <td className="border-b border-gray-100 px-2 py-1" {...props} />
    ),
  };

  return (
    <div className={className}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
