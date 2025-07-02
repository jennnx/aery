# GitHub Issue Creation SOP

## Overview

This guide defines how Product Managers and Senior Engineers collaborate to create actionable GitHub Issues for the engineering team.

## Size Definitions

- **XS**: Trivial changes (< 1 hour) - Change text, fix typo, adjust styling
- **S**: Simple features (2-4 hours) - Add validation, create basic UI component
- **M**: Standard features (1-2 days) - Implement full flow within one module
- **L**: Complex features (3-5 days) - Multi-module integration, new patterns
- **XL**: Epic/Tracking (1+ weeks) - Used for organization, broken into smaller tasks

## Epic/PRD Process

For new features or major changes:

1. PM creates an Epic using the Epic template
2. PM and Senior Engineer collaborate on task breakdown
3. Individual tasks are created using the standard Issue template
4. Tasks are linked as children of the Epic

## Division of Responsibility

### Product Manager Writes:

- **Context**: Why this matters (scales with size - one line for XS, paragraph for L)
- **Acceptance Criteria**: Definition of done from user/business perspective
- **User Story** (if applicable): Who benefits and how

### Senior Engineer Writes:

- **Technical Approach**: High-level implementation strategy
- **Code References**: "See similar pattern in X"
- **Key Considerations**: Non-obvious technical decisions or gotchas

## When to Use Each Template

### Use the Epic Template when:

- Building a new feature that requires multiple tasks
- The work spans multiple sprints
- You need to align on the overall vision before breaking down tasks
- Multiple engineers will be involved

### Use the Issue Template when:

- Creating a standalone task
- Breaking down tasks from an existing Epic
- Making quick fixes or improvements
- The work is contained to a single module/area

### Do:

- Scale detail with complexity
- Reference existing patterns over explaining
- Focus on the "why" before the "how"
- Include just enough context to work independently

### Don't:

- Write line-by-line instructions
- Duplicate what's in CLAUDE.md
- Create walls of text for simple tasks
- Assume domain knowledge for business context

## Issue Title Format

```
[SIZE] Clear, actionable description
```

Examples:

- `[XS] Fix typo in quiz creation success message`
- `[M] Add email validation to business profile service`
- `[L] Implement HubSpot CRM integration`

## Quality Checklist

Before creating the issue, ensure:

- [ ] Size is appropriate for the scope
- [ ] Junior engineer can understand the business context
- [ ] Technical approach references existing patterns
- [ ] Acceptance criteria are measurable
- [ ] Issue can be completed independently
