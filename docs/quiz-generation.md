# Aery Quiz Generation — Quick Guide (WIP)

**Audience:** Eng & PM
**Scope:** How Aery goes from a profiled business + user request to **three quiz concepts**. _Stops before writing questions/answers or creating the quiz object._

---

## 1) Inputs

- **Business Profile Research** — Unstructured markdown about the company (what they sell, audience, offers, voice).
- **User Preferences** — Goal (Generate Leads / Match Product / Viral Buzz / Qualify), any goal‑specific details, lead‑capture settings, comments. _(“Yes, I have an idea” paths are TBD.)_
- **Research Packs (RPs)** — Pre‑built industry × business‑model handbooks with patterns and examples.

---

## 2) Flow at a Glance

1. Collect **Business Profile** + **User Preferences** (default “No idea” path).
2. Build **candidate RPs** by `(vertical, business model)`.
3. **Router model** reads the profile + preferences + candidate RPs and returns two **ordered lists**: **high matches** and **partial matches**.
4. **Select up to 3 RPs**: take all from **high** first (in order), then top up from **partial** (in order). Preserve which were high vs partial.
5. **Fetch** the selected RPs from DB.
6. Send **Business Profile + User Preferences + up to 3 RPs** to the **Thinker model**.
7. Thinker returns **three quiz concepts**: **Best Choice**, **Runner‑up**, **Creative**. (Short title + rationale + risks.)

---

## 3) Matching Rules (Router)

- **HIGH (Directly translatable):** Similar buyers, similar customer pain points, similar AOV and marketing tactics.
  _Examples:_ B2B SaaS marketing tools → CRM analytics SaaS; DTC beauty → DTC cosmetics with similar AOV/repurchase.
- **PARTIAL (Adjacent; needs adaptation):** Neighbor market/model where customer behavior or expectations differ, but core patterns are still useful with adaptation.
  _Examples:_ Life vs Auto Insurance; CRM SaaS vs Notetaking SaaS.
- If nothing fits, both lists may be empty (see fallback - section 5).

---

## 4) Thinker Output

- Exactly **three** concepts labeled **Best / Runner‑up / Creative**.

---

## 5) NONE Fallback (WIP)

If router returns no matches: use a **Universal Best‑Practices pack** and proceed. _(Option to add 1–2 clarifier questions later.)_

---

## 6) Presentation (WIP)

Show three cards (**Best / Runner‑up / Creative**) with title, pattern, brief rationale, and risks. User selects one. _(Comparison view and details drawer are potential enhancements.)_

---

## 7) Next Steps

- Finalize NONE fallback behavior and whether to ask clarifiers.
- Define the “Yes (idea)” paths.
- Lock the final prompts for Router and Thinker.
- Decide minimal UI details for the three cards and selection.
