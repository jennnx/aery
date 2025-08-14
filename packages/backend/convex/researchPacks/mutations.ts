import { mutation } from "../_generated/server";
import { v } from "convex/values";
import stringify from "fast-json-stable-stringify";

const ResearchSource = v.object({
  id: v.string(),
  title: v.string(),
  url: v.string(),
});
const ResearchStat = v.object({
  id: v.string(),
  text: v.string(),
  source: v.string(),
});
const ResearchPack = v.object({
  vertical: v.string(),
  businessModel: v.string(),
  compiledAt: v.string(),
  sources: v.array(ResearchSource),
  statistics: v.array(ResearchStat),
  report: v.string(),
});

export const upsertMany = mutation({
  args: { packs: v.array(ResearchPack) },
  returns: v.object({
    inserted: v.number(),
    updated: v.number(),
    skipped: v.number(),
    messages: v.array(v.string()),
  }),
  handler: async (ctx, args) => {
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const messages: string[] = [];

    for (const pack of args.packs) {
      // Use compiledAt index then filter for exact vertical + businessModel match
      const candidates = await ctx.db
        .query("researchPacks")
        .withIndex("by_compiled_at", (q) => q.eq("compiledAt", pack.compiledAt))
        .collect();

      const existing = candidates.find(
        (c) =>
          c.vertical === pack.vertical &&
          c.businessModel === pack.businessModel,
      );

      if (!existing) {
        await ctx.db.insert("researchPacks", pack);
        inserted += 1;
        messages.push(
          `[INSERT] ${pack.vertical} | ${pack.businessModel} | ${pack.compiledAt}`,
        );
        continue;
      }

      const prev = {
        vertical: existing.vertical,
        businessModel: existing.businessModel,
        compiledAt: existing.compiledAt,
        sources: existing.sources,
        statistics: existing.statistics,
        report: existing.report,
      };
      const prevCanonical = stringify(prev);
      const nextCanonical = stringify(pack);

      if (prevCanonical === nextCanonical) {
        skipped += 1;
        messages.push(
          `[SKIP]   ${pack.vertical} | ${pack.businessModel} | ${pack.compiledAt} (no changes)`,
        );
        continue;
      }

      await ctx.db.patch(existing._id, pack);
      updated += 1;
      messages.push(
        `[UPDATE] ${pack.vertical} | ${pack.businessModel} | ${pack.compiledAt}`,
      );
    }

    return { inserted, updated, skipped, messages };
  },
});
