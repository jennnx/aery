'use node';

import { compile } from '@mdx-js/mdx';
import { z } from 'zod';
import { zAction } from '../utils/zod';

export const compileMdxForResult = zAction({
  args: {
    markdownContent: z.string(),
  },
  returns: z.object({ code: z.string() }),
  handler: async (_ctx, args): Promise<{ code: string }> => {
    const code = String(await compile(args.markdownContent, { outputFormat: 'function-body' }));
    return { code };
  },
});
