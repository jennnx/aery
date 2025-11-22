# Example: New Structured Blocks Prompt

This shows what the LLM now sees when generating MDX results.

## Key Improvements

1. **JSON Schema for Props** - Enum values are now in explicit arrays, not buried in prose
2. **Template-Based Composition** - Clean helper functions instead of `sections.push()`
3. **Strict Type Information** - Clear guidance on string vs number vs enum props
4. **Anti-Patterns Section** - Explicit examples of what NOT to do

## Sample Output (Score Block)

```xml
<block name="score">
  <component_name>Score</component_name>
  <one_liner>Scored assessment display</one_liner>
  <description>The Score block displays a single 0-100 numeric assessment with a visual representation and quality band. Use within ScoreGroup if there are more than 1 criteria to grade against. If using alone, render standalone. Three variants offer different visual styles.</description>
  
  <props_schema type="json">
{
  "label": {
    "type": "string",
    "required": true,
    "description": "Metric or category name"
  },
  "value": {
    "type": "number",
    "required": true,
    "description": "Score value (automatically clamped to range)"
    "range": "0-100"
  },
  "band": {
    "type": "string",
    "required": true,
    "description": "Quality tier that determines color: Low=red, Medium=blended, High=primary"
    "enum": ["Low","Medium","High"],
    "note": "EXACTLY one of these values (case-sensitive)"
  },
  "hint": {
    "type": "string",
    "required": false,
    "description": "Explanatory text below the score (defaults to percentage for bar variant)"
  },
  "variant": {
    "type": "string",
    "required": false,
    "description": "Visual style: ring=circular progress, bar=horizontal bar, tile=letter grade"
    "enum": ["ring","bar","tile"],
    "note": "EXACTLY one of these values (case-sensitive)"
    "default": "ring"
  }
}
  </props_schema>
  
  <visual>All variants render in rounded card with light background. RING: Circular conic-gradient progress with centered value. BAR: Horizontal progress bar with percentage fill. TILE: Letter grade badge (A+ to D based on score). Band chip is small rounded pill with variant-colored background.</visual>
  <accepts_children>false</accepts_children>
  
  <example>
<Score label="Content Quality" value={72} band="Medium" hint="Strong foundation with room for optimization" variant="ring" />
  </example>
</block>
```

## Syntax Section (Now Included)

```xml
<syntax>
CRITICAL RULES:
1. Component names MUST use PascalCase (e.g., <Score>, <ScoreGroup>, <Preamble>)
2. Prop names MUST use camelCase (e.g., label, value, variant)
3. String props use double quotes: label="Content Quality"
4. Number props use curly braces: value={72}
5. Enum props use quoted strings (case-sensitive): band="Medium"
6. Boolean props use curly braces: disabled={true}

Basic component syntax:
<ComponentName prop1="value" prop2={numericValue}>
  Optional child content
</ComponentName>

Self-closing (no children):
<ComponentName prop1="value" prop2={numericValue} />

ANTI-PATTERNS (DO NOT DO):
❌ <score> - Wrong case (use <Score>)
❌ band="medium" - Wrong case for enum (use band="Medium")
❌ value="72" - String instead of number (use value={72})
❌ variant="medium" - Hallucinated value not in enum
❌ <Score Label="..." Value={...}> - Props must be camelCase
</syntax>
```

## Benefits

### Before (Prose)
```
api: 'label (required): Metric name. value (required): Score from 0-100 (auto-clamped). band (required): Quality tier—"Low", "Medium", or "High". variant (optional): "ring" (default, circular), "bar" (horizontal progress), or "tile" (letter grade).'
```

**Problems:**
- Enum values buried in long sentences
- Easy to miss the exact case ("Medium" vs "medium")
- Type information implicit
- Descriptions mixed with constraints

### After (Structured JSON Schema)
```json
"band": {
  "type": "string",
  "required": true,
  "enum": ["Low", "Medium", "High"],
  "note": "EXACTLY one of these values (case-sensitive)",
  "description": "Quality tier that determines color"
}
```

**Benefits:**
- ✅ Enum values in scannable array format
- ✅ Explicit case-sensitive warning
- ✅ Clear separation of constraints vs description
- ✅ Type information explicit
- ✅ Required vs optional immediately visible

## Next Steps

This structured format should dramatically reduce:
1. **Incorrect casing** (band="medium" → band="Medium")
2. **Hallucinated enum values** (variant="large" when only ring/bar/tile exist)
3. **Type confusion** (value="72" → value={72})
4. **Component name errors** (<score> → <Score>)







