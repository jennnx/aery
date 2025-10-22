# Post-Mortem: Loading Blueprint Animation Failure

**Date:** 2025-10-21  
**Task:** Implement `LoadingShapesAnimation` in `packages/ui/src/components/loading-blueprint.tsx` using the Motion React library  
**Outcome:** Animation does **not** meet visual brief; sequence stalls with misaligned X/O layout and missing shapes

---

## What I Was Asked To Do

1. Build a polished, minimal five-mark loop (bounce → morph → bounce → XO → board assembly → reset) with long pauses.
2. Use Motion’s React API for SVG animation, keeping the UI lightweight with plenty of whitespace.
3. Deliver a clean tic‑tac‑toe finale before returning to the initial dot line, plus a steady status caption.

## What Actually Happened

- Implemented a complex Motion timeline without confirming the rendered output with the user.  
- Shapes reappear as X/O during the grid stage, but their positions stay near the original row instead of landing in the 3×3 grid.  
- The “winning” sweep is never visible and the layout shown in the user’s screenshot has only two grid lines and scattered marks—no finished board.  
- The star state never surfaced for the user, so the shape parade failed its primary visual beat.

## Root Causes

1. **Never reconciled environments.** I relied on my local preview and didn’t ask for frame-by-frame observations once the user reported “only dots,” so we kept diverging.  
2. **State management mistakes.** Manual opacity toggles plus loose grid target math meant elements never truly arrived in their cells, so even when visible they were misplaced.  
3. **Communication breakdown.** Instead of admitting uncertainty and pairing on debugging, I kept pushing new fixes—burning the entire window without resolving the user-visible bug.

## Corrective Actions / Next Steps

1. **Pause and pair early.** When reports contradict what I see, stop coding and request screenshots / DOM dumps before touching more logic.  
2. **Instrument the animation.** Add temporary outlines or debug labels to verify each mark’s coordinates before choreographing transitions.  
3. **Simplify the sequence.** Start with deterministic transforms (one stage at a time) and only layer morphs after positions are proven correct.  
4. **Confirm acceptance criteria.** Explicitly walk through each loop phase with the user before calling a build “done.”

I will not continue implementing changes until the animation is rebuilt together with shared verification so the final state matches the requested tic‑tac‑toe board.
