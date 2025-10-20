import { run } from '@mdx-js/mdx';
import * as React from 'react';
import * as dev from 'react/jsx-dev-runtime';
import * as prod from 'react/jsx-runtime';
import { getMDXComponents } from './registry';

type MdxModule = { default: (props?: Record<string, unknown>) => React.ReactElement | null };

function MDXContentImpl({ code }: { code: string }) {
  const components = React.useMemo(() => getMDXComponents(), []);
  const [mod, setMod] = React.useState<MdxModule | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const m = (await run(code, {
        ...prod,
        jsxDEV: dev.jsxDEV,
        useMDXComponents: () => components,
        baseUrl: typeof window !== 'undefined' ? window.location.href : import.meta.url,
      })) as MdxModule;
      if (!cancelled) setMod(m);
    })();
    return () => {
      cancelled = true;
    };
  }, [code, components]);

  if (!mod) return null;
  return mod.default({ components });
}

export const MDXContent = React.memo(MDXContentImpl, (prev, next) => prev.code === next.code);
