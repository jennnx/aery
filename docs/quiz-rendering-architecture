# Quiz Rendering Architecture

Purpose: a fast mental model so you know exactly where to look to change runtime/preview quiz behavior or visuals.

## Entry points (decide phase + build props)

- Hosted runtime: `apps/hosted/src/pages/runtime-quiz.tsx`
- Editor preview: `apps/web/src/feature/quizzes/components/quiz-preview-page.tsx`

Both compute:

- `phase`: welcome | inProgress | result/complete
- `messages: QuizChatMessage[]`: assistant and user messages rendered as chat bubbles (includes current question prompt)
- `composer`: handlers + `QuestionRenderModel` for the active question (controls only)
- `surfaceProps`: layout hooks for the surface

## Shared renderer (pure UI)

- `packages/quiz-ui/src/components/quiz-renderer.tsx` (renders messages array; mounts the composer)
- `packages/quiz-ui/src/components/quiz-surface.tsx` (page layout + single scrollable area)
- `packages/quiz-ui/src/components/message.tsx` (Assistant/User message wrappers)
- `packages/ui/src/components/ai-elements/message.tsx` (message variants/styles)
- `packages/quiz-ui/src/components/question-composer.tsx` (active question prompt + controls)
- `packages/ui/src/components/ai-elements/conversation.tsx` (StickToBottom scrolling)

## Data flow

- Payload: `QuizReleasePayload` with `C` (config/theme/welcome) and `Q` (questions).
- Runtime state: `use-quiz-runtime` (phase, currentIndex, answers) in hosted app.
- Preview uses local state with equivalent shape.

## Render pipeline

1. Page loads payload and state → computes `messages` (including the current question's assistant prompt) and `QuestionRenderModel` for current question.
2. Page renders `<QuizRenderer ...>` with `theme`, `logoUrl`, `messages`, optional `progress`, `composer`, and `surfaceProps`.
3. `QuizRenderer` wraps with `QuizThemeProvider`, renders `QuizSurface` and supplies content:
   - Messages mapped to `AssistantMessage` / `UserMessage`.
   - `QuestionComposer` rendered at the bottom (non-growing, i.e., `flex-none`).
4. `QuizSurface` uses `ChatContainer` to center the column and provides a single `overflow-y-auto` area for scrolling content (messages). Optional Aery watermark.
5. `QuestionComposer` renders only the interactive controls (options grid or inputs + Skip/Send). Interactions call handlers → update state → page recomputes `messages` and the next active question → re-render.

## Diagram

```mermaid
flowchart TB
  Page["RuntimeQuiz / QuizPreviewPage"]
  Page --> Renderer["QuizRenderer"]
  Renderer --> ThemeProv["QuizThemeProvider"]
  ThemeProv --> Surface["QuizSurface"]
  Surface --> Column["ChatContainer (center column)"]
  Column --> Content["Scrollable content"]
Content --> Messages["Messages array (assistant + user)"]
Messages --> AMsg["AssistantMessage"]
Messages --> UMsg["UserMessage"]
  Column --> Composer["QuestionComposer (active question)"]
  Composer --> Controls["Options / Inputs / Send"]
  Controls --> Handlers["onPick / onToggle / onSubmit / onSkip"]
  Handlers --> State["answers + currentIndex"]
  State --> History
```

## Where to change what

- Overall look/spacing/layout: `quiz-surface.tsx` and `chat-container.tsx`.
- Message bubble visuals/avatars: `message.tsx` (quiz-ui + ui/ai-elements) and `AssistantMessage` props in `quiz-renderer.tsx`.
- Active question UI/logic: `question-composer.tsx` (controls only: renderers for single/multi/likert/text/number, send/skip rules) and `multiple-choice-options.tsx`.
- Progress bar: top block inside `quiz-renderer.tsx`.
- Welcome screen: `welcome-screen.tsx` (full/split layouts, CTA), still wrapped by `QuizSurface`.
- Scrolling issues: ensure only one scroll container (the `QuizSurface` content). `QuizRenderer` keeps composer `flex-none` so content can scroll.

## Preview vs Runtime

Both share the same renderer/components. Preview and runtime both build a `messages` list; the current question's assistant prompt is part of that list. Most UI fixes in `packages/quiz-ui` apply to both.
