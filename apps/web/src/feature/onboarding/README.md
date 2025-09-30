## Onboarding Chat Flow (Reducer-based FSM)

The onboarding chat is a small, deterministic state machine rendered as a local reducer with an effect queue. The reducer (`state/onboarding-machine.ts`) manages phases, appends user/assistant messages, and injects loader status messages. The hook (`hooks/use-onboarding-chat.ts`) executes async effects (checkUrl, startBusinessResearch, startIdeation) and dispatches completion events. Loader messages are updated in place from loading → success/error for smooth UX.

```mermaid
flowchart TD
    A[Start Onboarding] --> B[Ask for Business URL]

    B --> C{Has URL?}
    C -->|Yes| D[Async Call: Make request to 'check_url' endpoint]
    D --> E{Endpoint returns true?}
    E -->|Yes| F[Success: Get summary of content at URL]
    F --> G["Get Confirmation: 'The website seems to be about [summary].... Is this the right site?'"]
    G --> H{Confirmed?}
    H -->|Yes| I[Async Call: start_business_research with URL]
    H -->|No| J[Start over: Ask for URL again or choose no URL]
    J --> B

    E -->|No| K[Failure: Couldn't load URL - Start over: Ask for URL again or choose no URL]
    K --> B

    C -->|No| L["Tell us as much as you can about your business. You can copy + paste your landing page or other documents..."]
    L --> M[Async Call: start_business_research with noURL option]

    I --> N[Step 2: Ask if user has specific quiz ideas or goals. Else, Aery creates the best quiz based on business context]
    M --> N

    N --> O[Step 2 Confirmed & Finished]
    O --> P[Show 'Start Ideating' Button]
    P --> Q[User Presses 'Start Ideating']
    Q --> T[Async Call: start_ideating endpoint]
    T --> R[Loading State]
    R --> S[End Onboarding / Proceed to Ideation]

    style A fill:#e1f5fe
    style S fill:#c8e6c9
    style D fill:#fff3e0
    style I fill:#fff3e0
    style M fill:#fff3e0
    style T fill:#fff3e0
```

Notes on implementation

- Loader states are represented by assistant status messages and updated in place to success/error when effects resolve (e.g., checkingUrl → success/error; researching → success; ideating → success).
- On URL failure or site not confirmed, the flow returns to Ask URL.
- After research completes, Step 2 collects goals/preferences; confirmation shows a Start Ideating CTA.
- All transitions are pure in the reducer; async I/O is executed by the hook and fed back as events.
