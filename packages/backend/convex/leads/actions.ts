'use node';

import { compile } from '@mdx-js/mdx';
import { z } from 'zod';
import { repairMDX } from '../runtime/repair_mdx';
import { zAction } from '../utils/zod';

export const compileMdxForResult = zAction({
  args: {
    markdownContent: z.string(),
  },
  returns: z.object({ code: z.string() }),
  handler: async (_ctx, args): Promise<{ code: string }> => {
    // Repair common LLM-generated MDX issues before compilation
    const repairedContent = repairMDX(args.markdownContent);
    const code = String(await compile(repairedContent, { outputFormat: 'function-body' }));
    return { code };
  },
});
